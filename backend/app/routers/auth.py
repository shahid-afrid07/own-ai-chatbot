import hmac

from fastapi import APIRouter, HTTPException, Request, Response
from pydantic import BaseModel, Field

from ..config import settings
from ..security import SESSION_COOKIE, SESSION_TTL_SECONDS, create_session_token, has_valid_session

router = APIRouter(prefix="/api/auth", tags=["auth"])


class LoginRequest(BaseModel):
    password: str = Field(min_length=1, max_length=512)


@router.get("/session")
async def session(request: Request) -> dict[str, bool | str]:
    if not settings.app_password:
        return {"required": False, "authenticated": True, "provider": settings.model_provider}
    return {"required": True, "authenticated": has_valid_session(request), "provider": settings.model_provider}


@router.post("/login")
async def login(payload: LoginRequest, response: Response) -> dict[str, bool]:
    if not settings.app_password:
        return {"authenticated": True}
    if not hmac.compare_digest(payload.password, settings.app_password):
        raise HTTPException(status_code=401, detail="That password didn’t match.")
    response.set_cookie(
        SESSION_COOKIE,
        create_session_token(),
        max_age=SESSION_TTL_SECONDS,
        httponly=True,
        secure=settings.secure_cookies,
        samesite="lax",
        path="/",
    )
    return {"authenticated": True}


@router.post("/logout")
async def logout(response: Response) -> dict[str, bool]:
    response.delete_cookie(SESSION_COOKIE, path="/", httponly=True, secure=settings.secure_cookies, samesite="lax")
    return {"authenticated": False}
