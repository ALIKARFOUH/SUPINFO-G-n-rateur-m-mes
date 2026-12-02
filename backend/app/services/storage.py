import uuid
from pathlib import Path
from PIL import Image

from app.config import Settings
from app.services.image_service import generate_webp_thumbnail, save_png_image


class MemeStorage:
    def __init__(self, settings: Settings) -> None:
        self.settings = settings

    def save_meme_assets(
        self,
        rendered_image: Image.Image,
        original_image: Image.Image | None = None,
    ) -> dict[str, str | int | None]:
        self.settings.ensure_directories()
        meme_id = str(uuid.uuid4())

        meme_filename = f"{meme_id}.png"
        thumbnail_filename = f"{meme_id}.webp"
        original_filename: str | None = None

        width, height = save_png_image(
            rendered_image, self.settings.memes_dir / meme_filename
        )
        generate_webp_thumbnail(
            rendered_image,
            self.settings.thumbnails_dir / thumbnail_filename,
            max_size=self.settings.thumbnail_max_size,
        )

        if original_image is not None:
            original_filename = f"{meme_id}_orig.png"
            save_png_image(
                original_image, self.settings.originals_dir / original_filename
            )

        return {
            "id": meme_id,
            "meme_filename": meme_filename,
            "thumbnail_filename": thumbnail_filename,
            "original_filename": original_filename,
            "width": width,
            "height": height,
        }

    def delete_meme_assets(
        self,
        meme_filename: str,
        thumbnail_filename: str,
        original_filename: str | None = None,
    ) -> None:
        targets: list[Path] = [
            self.settings.memes_dir / meme_filename,
            self.settings.thumbnails_dir / thumbnail_filename,
        ]
        if original_filename:
            targets.append(self.settings.originals_dir / original_filename)

        for path in targets:
            try:
                if path.exists():
                    path.unlink()
            except OSError:
                pass
