from fastapi import APIRouter

from app.schemas import TemplateItem
from app.services.image_service import TEMPLATE_DEFINITIONS

router = APIRouter(prefix="/templates", tags=["Templates"])


@router.get("", response_model=list[TemplateItem])
def list_templates() -> list[TemplateItem]:
    return [
        TemplateItem(
            id=tpl["id"],
            name=tpl["name"],
            name_en=tpl["name_en"],
            category=tpl["category"],
            url=f"/static/templates/{tpl['filename']}",
            width=tpl["width"],
            height=tpl["height"],
            default_layers=tpl["default_layers"],
        )
        for tpl in TEMPLATE_DEFINITIONS
    ]
