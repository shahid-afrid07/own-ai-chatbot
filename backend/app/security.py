import hashlib
import hmac
import time

from fastapi import Request

from .config import settings

SESSION_COOKIE = "rune_session"
SESSION_TTL_SECONDS = 60 * 60 * 24 * 14


def create_session_token() -> str:
    expires_at = str(int(time.time()) + SESSION_TTL_SECONDS)
    secret = settings.session_secret or settings.app_password
    signature = hmac.new(secret.encode(), expires_at.encode(), hashlib.sha256).hexdigest()
    return f"{expires_at}.{signature}"


def has_valid_session(request: Request) -> bool:
    token = request.cookies.get(SESSION_COOKIE, "")
    try:
        expires_at, signature = token.split(".", 1)
        if int(expires_at) < int(time.time()):
            return False
    except (ValueError, TypeError):
        return False
    secret = settings.session_secret or settings.app_password
    expected = hmac.new(secret.encode(), expires_at.encode(), hashlib.sha256).hexdigest()
    return hmac.compare_digest(signature, expected)
