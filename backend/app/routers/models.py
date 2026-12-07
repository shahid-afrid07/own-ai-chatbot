from fastapi import APIRouter

from ..config import settings
from ..services.ollama_service import get_model_service

router = APIRouter(prefix="/api", tags=["models"])


@router.get("/models")
async def models() -> dict:
    names = await get_model_service().list_models()
    preferred = (
        settings.hf_model_id if settings.model_provider == "huggingface"
        else settings.gemini_model if settings.model_provider == "gemini"
        else settings.default_model
    )
    default = preferred if preferred in names else (names[0] if names else None)
    return {"models": names, "default": default}
