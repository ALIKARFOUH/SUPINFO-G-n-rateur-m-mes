import json
import math
import re
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy import desc, func, or_, select
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models import Meme
from app.schemas import LikeResponse, MemeListResponse, MemeResponse
from app.services.image_service import ImageValidationError, validate_and_load_image
from app.services.storage import MemeStorage

router = APIRouter(prefix="/memes", tags=["Memes"])


def _extract_searchable_text(title: str, layers_raw: str) -> str:
    parts = [title.strip()] if title else []
    try:
        layers = json.loads(layers_raw)
        if isinstance(layers, list):
            for layer in layers:
                if isinstance(layer, dict) and layer.get("text"):
                    parts.append(str(layer["text"]).strip())
    except json.JSONDecodeError:
        pass
    return " ".join(p for p in parts if p).lower()


def _slugify(value: str) -> str:
    slug = re.sub(r"[^a-zA-Z0-9_-]+", "-", value.strip().lower()).strip("-")
    return slug[:40] or "meme"


@router.get("", response_model=MemeListResponse)
def list_memes(
    q: str | None = Query(default=None, description="Search in title or captions"),
    sort: str = Query(default="newest", pattern="^(newest|popular)$"),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=12, ge=1, le=50),
    db: Session = Depends(get_db),
) -> MemeListResponse:
    stmt = select(Meme)
    count_stmt = select(func.count(Meme.id))

    if q and q.strip():
        pattern = f"%{q.strip().lower()}%"
        filter_cond = or_(
            func.lower(Meme.title).like(pattern),
            func.lower(Meme.searchable_text).like(pattern),
        )
        stmt = stmt.where(filter_cond)
        count_stmt = count_stmt.where(filter_cond)

    if sort == "popular":
        stmt = stmt.order_by(desc(Meme.likes), desc(Meme.created_at))
    else:
        stmt = stmt.order_by(desc(Meme.created_at))

    total = db.scalar(count_stmt) or 0
    pages = max(1, math.ceil(total / limit))
    offset = (page - 1) * limit
    memes = db.scalars(stmt.offset(offset).limit(limit)).all()

    return MemeListResponse(
        items=[MemeResponse.from_orm_meme(m) for m in memes],
        total=total,
        page=page,
        limit=limit,
        pages=pages,
    )


@router.post("", response_model=MemeResponse, status_code=status.HTTP_201_CREATED)
async def create_meme(
    image: UploadFile = File(..., description="Rendered meme PNG/JPEG/WEBP"),
    original_image: UploadFile | None = File(
        default=None, description="Optional original base image for Remix"
    ),
    title: str = Form(default="", max_length=140),
    layers_json: str = Form(default="[]"),
    db: Session = Depends(get_db),
) -> MemeResponse:
    # Validate layers_json format
    try:
        parsed_layers = json.loads(layers_json) if layers_json else []
        if not isinstance(parsed_layers, list):
            raise ValueError("layers_json must be a JSON array")
        normalized_layers_json = json.dumps(parsed_layers, ensure_ascii=False)
    except (json.JSONDecodeError, ValueError) as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid layers_json: {exc}",
        ) from exc

    raw_image_bytes = await image.read()
    try:
        rendered_pil = validate_and_load_image(
            raw_image_bytes, settings.max_upload_size_bytes
        )
    except ImageValidationError as exc:
        status_code = (
            status.HTTP_413_REQUEST_ENTITY_TOO_LARGE
            if "exceeds maximum" in str(exc)
            else status.HTTP_400_BAD_REQUEST
        )
        raise HTTPException(status_code=status_code, detail=str(exc)) from exc

    original_pil = None
    if original_image is not None:
        raw_orig_bytes = await original_image.read()
        if raw_orig_bytes:
            try:
                original_pil = validate_and_load_image(
                    raw_orig_bytes, settings.max_upload_size_bytes
                )
            except ImageValidationError as exc:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Invalid original image: {exc}",
                ) from exc

    storage = MemeStorage(settings)
    assets = storage.save_meme_assets(rendered_pil, original_pil)

    clean_title = title.strip()
    if not clean_title and parsed_layers:
        first_text = next(
            (str(l.get("text", "")).strip() for l in parsed_layers if isinstance(l, dict) and l.get("text")),
            "",
        )
        clean_title = first_text[:100]

    meme = Meme(
        id=str(assets["id"]),
        title=clean_title or "Mème sans titre",
        meme_filename=str(assets["meme_filename"]),
        thumbnail_filename=str(assets["thumbnail_filename"]),
        original_filename=(
            str(assets["original_filename"])
            if assets["original_filename"] is not None
            else None
        ),
        layers_json=normalized_layers_json,
        searchable_text=_extract_searchable_text(clean_title, normalized_layers_json),
        width=int(assets["width"]),
        height=int(assets["height"]),
        likes=0,
    )

    db.add(meme)
    db.commit()
    db.refresh(meme)
    return MemeResponse.from_orm_meme(meme)


@router.get("/{meme_id}", response_model=MemeResponse)
def get_meme(meme_id: str, db: Session = Depends(get_db)) -> MemeResponse:
    meme = db.get(Meme, meme_id)
    if not meme:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Meme not found"
        )
    return MemeResponse.from_orm_meme(meme)


@router.get("/{meme_id}/download")
def download_meme(meme_id: str, db: Session = Depends(get_db)) -> FileResponse:
    meme = db.get(Meme, meme_id)
    if not meme:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Meme not found"
        )
    file_path = settings.memes_dir / meme.meme_filename
    if not file_path.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Meme image file missing"
        )
    filename = f"memeforge-{_slugify(meme.title)}.png"
    return FileResponse(
        path=file_path,
        media_type="image/png",
        filename=filename,
    )


@router.post("/{meme_id}/like", response_model=LikeResponse)
def like_meme(meme_id: str, db: Session = Depends(get_db)) -> LikeResponse:
    meme = db.get(Meme, meme_id)
    if not meme:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Meme not found"
        )
    meme.likes += 1
    db.commit()
    db.refresh(meme)
    return LikeResponse(id=meme.id, likes=meme.likes)


@router.delete("/{meme_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_meme(meme_id: str, db: Session = Depends(get_db)) -> None:
    meme = db.get(Meme, meme_id)
    if not meme:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Meme not found"
        )
    storage = MemeStorage(settings)
    storage.delete_meme_assets(
        meme.meme_filename, meme.thumbnail_filename, meme.original_filename
    )
    db.delete(meme)
    db.commit()
