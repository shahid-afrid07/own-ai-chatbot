import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv


PROJECT_ROOT = Path(__file__).resolve().parents[2]
load_dotenv(PROJECT_ROOT / ".env")


def _path_from_env(name: str, default: str) -> Path:
    value = Path(os.getenv(name, default)).expanduser()
    return value if value.is_absolute() else (PROJECT_ROOT / value).resolve()


@dataclass(frozen=True)
class Settings:
    model_provider: str = os.getenv("MODEL_PROVIDER", "ollama").strip().lower()
    hf_endpoint_url: str = os.getenv("HF_ENDPOINT_URL", "").rstrip("/")
    hf_model_id: str = os.getenv("HF_MODEL_ID", "Qwen/Qwen2.5-3B-Instruct").strip()
    hf_token: str = os.getenv("HF_TOKEN", "").strip()
    gemini_api_key: str = os.getenv("GEMINI_API_KEY", "").strip()
    gemini_model: str = os.getenv("GEMINI_MODEL", "gemini-2.5-flash-lite").strip()
    app_password: str = os.getenv("APP_PASSWORD", "")
    session_secret: str = os.getenv("SESSION_SECRET", "")
    secure_cookies: bool = os.getenv("SECURE_COOKIES", "false").lower() in {"1", "true", "yes"}
    ollama_base_url: str = os.getenv("OLLAMA_BASE_URL", "http://127.0.0.1:11434").rstrip("/")
    default_model: str = os.getenv("OLLAMA_DEFAULT_MODEL", "").strip()
    embedding_model: str = os.getenv("OLLAMA_EMBEDDING_MODEL", "nomic-embed-text").strip()
    database_path: Path = _path_from_env("DATABASE_PATH", "data/privatemind.db")
    upload_dir: Path = _path_from_env("UPLOAD_DIR", "data/uploads")
    max_upload_mb: int = max(1, int(os.getenv("MAX_UPLOAD_MB", "10")))
    cors_origins: tuple[str, ...] = tuple(
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS",
            "http://127.0.0.1:5173,http://localhost:5173",
        ).split(",")
        if origin.strip()
    )


settings = Settings()
