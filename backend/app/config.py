import os
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


BACKEND_DIR = Path(__file__).resolve().parent.parent
IS_VERCEL = os.environ.get("VERCEL") == "1"
VERCEL_TMP_DIR = Path("/tmp/memeforge")

DEFAULT_DB_PATH = (
    VERCEL_TMP_DIR / "memes.db" if IS_VERCEL else BACKEND_DIR / "memes.db"
)
DEFAULT_UPLOAD_DIR = (
    VERCEL_TMP_DIR / "uploads" if IS_VERCEL else BACKEND_DIR / "uploads"
)


class Settings(BaseSettings):
    app_name: str = "MemeForge — SUPINFO Meme Generator API"
    api_prefix: str = "/api/v1"
    database_url: str = f"sqlite:///{DEFAULT_DB_PATH.as_posix()}"
    upload_dir: Path = DEFAULT_UPLOAD_DIR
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
        writable_dirs = [
            self.upload_dir,
            self.memes_dir,
            self.originals_dir,
            self.thumbnails_dir,
        ]
        if IS_VERCEL:
            writable_dirs.insert(0, VERCEL_TMP_DIR)

        for directory in writable_dirs:
            directory.mkdir(parents=True, exist_ok=True)

        # Static/templates may live on a read-only filesystem on Vercel
        for static_path in (self.static_dir, self.templates_dir):
            if not static_path.exists():
                try:
                    static_path.mkdir(parents=True, exist_ok=True)
                except OSError:
                    pass


settings = Settings()
