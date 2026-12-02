from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config import settings
from app.database import init_db
from app.routers import memes, templates
from app.services.image_service import ensure_starter_templates


def _bootstrap_runtime() -> None:
    settings.ensure_directories()
    init_db()
    try:
        ensure_starter_templates(settings.templates_dir)
    except OSError:
        # Starter templates are already bundled in read-only deployments (e.g. Vercel)
        pass


@asynccontextmanager
async def lifespan(_app: FastAPI):
    _bootstrap_runtime()
    yield


# Bootstrap safely at import time as well for serverless platforms (Vercel)
_bootstrap_runtime()

app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    description="API REST pour le générateur de mèmes SUPINFO (upload, galerie, partage, remix, templates).",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/uploads", StaticFiles(directory=str(settings.upload_dir)), name="uploads")
app.mount("/static", StaticFiles(directory=str(settings.static_dir)), name="static")


@app.get(f"{settings.api_prefix}/health", tags=["Health"])
def health_check() -> dict[str, str]:
    return {"status": "ok", "service": "memeforge-api"}


app.include_router(memes.router, prefix=settings.api_prefix)
app.include_router(templates.router, prefix=settings.api_prefix)
