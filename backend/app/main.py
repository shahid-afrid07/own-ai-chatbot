from contextlib import asynccontextmanager

from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.staticfiles import StaticFiles

from .config import settings
from .database import initialize_database
from .routers import auth, chats, documents, health, models
from .security import has_valid_session


@asynccontextmanager
async def lifespan(_: FastAPI):
    initialize_database()
    yield


app = FastAPI(
    title="Rune AI API",
    description="Rune AI chat with hosted or local model access and document search.",
    version="0.1.0",
    lifespan=lifespan,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=list(settings.cors_origins),
    allow_credentials=True,
    allow_methods=["GET", "POST", "DELETE"],
    allow_headers=["Content-Type"],
)


@app.middleware("http")
async def require_app_password(request: Request, call_next):
    if (
        settings.app_password
        and request.url.path.startswith("/api/")
        and request.url.path not in {"/api/health", "/api/auth/session", "/api/auth/login"}
        and not has_valid_session(request)
    ):
        return JSONResponse(status_code=401, content={"detail": "Sign in to use Rune AI."})
    return await call_next(request)


app.include_router(health.router)
app.include_router(models.router)
app.include_router(chats.router)
app.include_router(documents.router)
app.include_router(auth.router)

frontend_dist = Path(__file__).resolve().parents[2] / "frontend" / "dist"
if frontend_dist.is_dir():
    app.mount("/", StaticFiles(directory=frontend_dist, html=True), name="frontend")
