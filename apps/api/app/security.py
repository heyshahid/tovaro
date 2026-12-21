import hashlib
import hmac
import os
import secrets
from typing import Optional
from cryptography.fernet import Fernet, InvalidToken

APP_ENV = os.getenv("APP_ENV", "development").lower()
IS_PROD = APP_ENV == "production"

_DEFAULT_SECRET = "change-me-to-a-random-32-byte-hex-string"
_DEFAULT_FERNET = "change-me-to-a-fernet-base64-key"

SECRET_KEY = os.getenv("SECRET_KEY", _DEFAULT_SECRET)
ENCRYPTION_KEY = os.getenv("ENCRYPTION_KEY", "")

if IS_PROD:
    if len(SECRET_KEY) < 32 or SECRET_KEY == _DEFAULT_SECRET:
        raise RuntimeError(
            "SECRET_KEY must be set to a strong random value in production."
        )
    if not ENCRYPTION_KEY or ENCRYPTION_KEY == _DEFAULT_FERNET:
        raise RuntimeError(
            "ENCRYPTION_KEY must be set to a valid Fernet key in production."
        )

if not ENCRYPTION_KEY or ENCRYPTION_KEY == _DEFAULT_FERNET:
    # Dev-only deterministic fallback derived from SECRET_KEY so restarts keep dev keys readable
    import base64

    _derived = hashlib.sha256(SECRET_KEY.encode("utf-8")).digest()
    _FERNET = Fernet(base64.urlsafe_b64encode(_derived))
else:
    _FERNET = Fernet(ENCRYPTION_KEY.encode("utf-8"))

SESSION_COOKIE_NAME = "acc_session"
SESSION_ABSOLUTE_TTL = 60 * 60 * 24 * 7  # 7 days
SESSION_IDLE_TTL = 60 * 60 * 24  # 24 hours
PBKDF2_ITERATIONS = 600_000


def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), salt.encode("utf-8"), PBKDF2_ITERATIONS
    )
    return f"{salt}${dk.hex()}"


def verify_password(password: str, stored: str) -> bool:
    try:
        salt, expected_hex = stored.split("$", 1)
    except ValueError:
        return False
    dk = hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), salt.encode("utf-8"), PBKDF2_ITERATIONS
    )
    return hmac.compare_digest(dk.hex(), expected_hex)


def hash_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def mask_secret(secret: Optional[str]) -> str:
    if not secret:
        return ""
    if len(secret) <= 4:
        return "****"
    return f"****{secret[-4:]}"


def encrypt_secret(plaintext: str) -> str:
    return _FERNET.encrypt(plaintext.encode("utf-8")).decode("ascii")


def decrypt_secret(ciphertext: str) -> str:
    try:
        return _FERNET.decrypt(ciphertext.encode("ascii")).decode("utf-8")
    except InvalidToken:
        return ""
