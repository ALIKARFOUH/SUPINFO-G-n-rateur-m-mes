from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


BACKEND_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    app_name: str = "MemeForge — SUPINFO Meme Generator API"
    api_prefix: str = "/api/v1"
    database_url: str = f"sqlite:///{(BACKEND_DIR / 'memes.db').as_posix()}"
    upload_dir: Path = BACKEND_DIR / "uploads"
    static_dir: Path = BACKEND_DIR / "static"
    max_upload_size_bytes: int = 10 * 1024 * 1024  # 10 MB
    thumbnail_max_size: int = 480
    cors_origins: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]

    model_config = SettingsConfigDict(
        env_prefix="MEMEFORGE_",
        env_file=".env",
        extra="ignore",
    )

    @property
    def memes_dir(self) -> Path:
        return self.upload_dir / "memes"

    @property
    def originals_dir(self) -> Path:
        return self.upload_dir / "originals"

    @property
    def thumbnails_dir(self) -> Path:
        return self.upload_dir / "thumbnails"

    @property
    def templates_dir(self) -> Path:
        return self.static_dir / "templates"

    def ensure_directories(self) -> None:
        for directory in (
            self.upload_dir,
            self.memes_dir,
            self.originals_dir,
            self.thumbnails_dir,
            self.static_dir,
            self.templates_dir,
        ):
            directory.mkdir(parents=True, exist_ok=True)


settings = Settings()
