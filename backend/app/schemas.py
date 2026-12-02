import json
from datetime import datetime
from typing import Any
from pydantic import BaseModel, ConfigDict, Field


class TextLayerSchema(BaseModel):
    id: str
    text: str = ""
    x: float = 0.5
    y: float = 0.1
    fontSize: int = 44
    fontFamily: str = "Anton"
    color: str = "#FFFFFF"
    strokeColor: str = "#000000"
    strokeWidth: int = 6
    align: str = "center"
    uppercase: bool = True
    rotation: float = 0.0
    shadow: bool = True


class MemeResponse(BaseModel):
    id: str
    title: str
    meme_url: str
    thumbnail_url: str
    original_url: str | None = None
    layers: list[dict[str, Any]] = Field(default_factory=list)
    width: int
    height: int
    likes: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

    @classmethod
    def from_orm_meme(cls, meme: Any) -> "MemeResponse":
        try:
            parsed_layers = json.loads(meme.layers_json) if meme.layers_json else []
            if not isinstance(parsed_layers, list):
                parsed_layers = []
        except json.JSONDecodeError:
            parsed_layers = []

        return cls(
            id=meme.id,
            title=meme.title,
            meme_url=f"/uploads/memes/{meme.meme_filename}",
            thumbnail_url=f"/uploads/thumbnails/{meme.thumbnail_filename}",
            original_url=(
                f"/uploads/originals/{meme.original_filename}"
                if meme.original_filename
                else None
            ),
            layers=parsed_layers,
            width=meme.width,
            height=meme.height,
            likes=meme.likes,
            created_at=meme.created_at,
        )


class MemeListResponse(BaseModel):
    items: list[MemeResponse]
    total: int
    page: int
    limit: int
    pages: int


class LikeResponse(BaseModel):
    id: str
    likes: int


class TemplateItem(BaseModel):
    id: str
    name: str
    name_en: str
    category: str
    url: str
    width: int
    height: int
    default_layers: list[dict[str, Any]] = Field(default_factory=list)
