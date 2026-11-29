import hashlib
import os
import secrets
import time
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from typing import Dict, List, Optional

from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from jose import JWTError, jwt
from passlib.context import CryptContext

from app.config import settings

# Argon2 primary with bcrypt fallback for compatibility
pwd_context = CryptContext(schemes=["argon2", "bcrypt"], deprecated="auto")

ALGORITHM = "HS256"

# Sliding window rate limiter for login and OTP endpoints
_rate_buckets: Dict[str, List[float]] = defaultdict(list)


def check_rate_limit(key: str, max_attempts: int = 10, window_seconds: int = 60) -> bool:
    now = time.time()
    bucket = [ts for ts in _rate_buckets[key] if now - ts < window_seconds]
    if len(bucket) >= max_attempts:
        _rate_buckets[key] = bucket
        return False
    bucket.append(now)
    _rate_buckets[key] = bucket
    return True


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    if not hashed_password:
        return False
    try:
        return pwd_context.verify(plain_password, hashed_password)
    except Exception:
        return False


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + (
        expires_delta or timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=ALGORITHM)


def decode_access_token(token: str) -> Optional[dict]:
    try:
        return jwt.decode(token, settings.SECRET_KEY, algorithms=[ALGORITHM])
    except JWTError:
        return None


def compute_sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def _get_aes_key() -> bytes:
    raw = settings.VAULT_MASTER_KEY.strip()
    try:
        key_bytes = bytes.fromhex(raw)
        if len(key_bytes) == 32:
            return key_bytes
    except ValueError:
        pass
    return hashlib.sha256(raw.encode("utf-8")).digest()


def encrypt_bytes_aes256_gcm(plaintext: bytes) -> bytes:
    """Encrypts bytes with AES-256-GCM; prepends 12-byte random nonce."""
    key = _get_aes_key()
    nonce = os.urandom(12)
    aesgcm = AESGCM(key)
    ciphertext = aesgcm.encrypt(nonce, plaintext, None)
    return nonce + ciphertext


def decrypt_bytes_aes256_gcm(blob: bytes) -> bytes:
    """Decrypts AES-256-GCM payload where first 12 bytes are the nonce."""
    key = _get_aes_key()
    nonce = blob[:12]
    ciphertext = blob[12:]
    aesgcm = AESGCM(key)
    return aesgcm.decrypt(nonce, ciphertext, None)


def generate_secure_token(nbytes: int = 16) -> str:
    return secrets.token_urlsafe(nbytes)
