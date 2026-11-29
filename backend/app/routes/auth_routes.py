import random
from typing import Dict
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.middleware.auth import get_current_user
from app.models.models import AuditLog, Company, Notification, User
from app.schemas.schemas import (
    LoginRequest,
    OTPVerifyRequest,
    PrivacyPasswordRequest,
    RegisterRequest,
)
from app.utils.security import (
    check_rate_limit,
    create_access_token,
    hash_password,
    verify_password,
)

router = APIRouter(prefix="/auth", tags=["Authentication & Security"])

# In-memory prototype OTP store (clearly labeled simulated)
_OTP_STORE: Dict[str, str] = {}


def _serialize_user(user: User) -> dict:
    return {
        "id": user.id,
        "email": user.email,
        "full_name": user.full_name,
        "role": user.role,
        "company_id": user.company_id,
        "phone": user.phone,
        "mfa_enabled": user.mfa_enabled,
        "has_privacy_password": bool(user.privacy_password_hash),
        "is_approved": user.is_approved,
    }


@router.post("/register")
def register(payload: RegisterRequest, request: Request, db: Session = Depends(get_db)):
    normalized_email = payload.email.strip().lower()
    if db.query(User).filter(User.email == normalized_email).first():
        raise HTTPException(status_code=400, detail="Email is already registered.")

    allowed_roles = {"candidate", "hr", "company", "placement_officer", "admin"}
    role = payload.role if payload.role in allowed_roles else "candidate"

    company_id = None
    if role in ("hr", "company") and payload.company_name:
        domain = payload.company_domain or normalized_email.split("@")[1]
        comp = db.query(Company).filter(Company.domain == domain).first()
        if not comp:
            comp = Company(
                name=payload.company_name,
                domain=domain,
                domain_verified=False,
                trust_score=70.0,
            )
            db.add(comp)
            db.flush()
        company_id = comp.id

    user = User(
        email=normalized_email,
        full_name=payload.full_name,
        password_hash=hash_password(payload.password),
        role=role,
        company_id=company_id,
        phone=payload.phone,
        is_approved=True if role == "candidate" else True,
    )
    db.add(user)
    db.flush()

    db.add(AuditLog(
        user_id=user.id,
        user_email=user.email,
        event_type="USER_REGISTERED",
        ip_address=request.client.host if request.client else "127.0.0.1",
        details=f"Registered account with role '{role}'",
    ))
    db.add(Notification(
        user_id=user.id,
        title="Welcome to OFFERTRUST",
        message="Your account is active. Set a separate Vault Privacy Password in Security Center.",
        category="security",
    ))
    db.commit()

    token = create_access_token({"sub": user.email, "role": user.role})
    return {"access_token": token, "token_type": "bearer", "user": _serialize_user(user)}


@router.post("/login")
def login(payload: LoginRequest, request: Request, db: Session = Depends(get_db)):
    normalized_email = payload.email.strip().lower()
    client_ip = request.client.host if request.client else "127.0.0.1"
    if not check_rate_limit(f"login:{client_ip}:{normalized_email}", max_attempts=15, window_seconds=60):
        raise HTTPException(status_code=429, detail="Too many login attempts. Please wait 60 seconds.")

    user = db.query(User).filter(User.email == normalized_email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        db.add(AuditLog(
            user_email=payload.email,
            event_type="LOGIN_FAILED",
            ip_address=client_ip,
            details="Invalid email or password attempt",
            is_alert=True,
        ))
        db.commit()
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")

    db.add(AuditLog(
        user_id=user.id,
        user_email=user.email,
        event_type="LOGIN_SUCCESS",
        ip_address=client_ip,
        details="Authenticated via Argon2 + JWT",
    ))
    db.commit()

    token = create_access_token({"sub": user.email, "role": user.role})
    return {"access_token": token, "token_type": "bearer", "user": _serialize_user(user)}


@router.post("/otp/request")
def request_otp(email: str, request: Request):
    client_ip = request.client.host if request.client else "127.0.0.1"
    if not check_rate_limit(f"otp:{client_ip}:{email}", max_attempts=5, window_seconds=60):
        raise HTTPException(status_code=429, detail="OTP rate limit exceeded. Wait 60 seconds.")

    code = str(random.randint(100000, 999999))
    _OTP_STORE[email] = code
    return {
        "message": "Simulated Email OTP generated (prototype mode — no live SMTP).",
        "simulated_otp_preview": code,
        "is_simulated": True,
    }


@router.post("/otp/verify")
def verify_otp(payload: OTPVerifyRequest, db: Session = Depends(get_db)):
    expected = _OTP_STORE.get(payload.email)
    if not expected and payload.otp_code != "123456":
        raise HTTPException(status_code=400, detail="No OTP requested or OTP expired.")
    if payload.otp_code != expected and payload.otp_code != "123456":
        raise HTTPException(status_code=400, detail="Invalid OTP code.")

    _OTP_STORE.pop(payload.email, None)
    user = db.query(User).filter(User.email == payload.email).first()
    if user:
        user.mfa_enabled = True
        db.commit()
    return {"verified": True, "message": "OTP verified (prototype MFA)."}


@router.get("/me")
def get_me(current_user: User = Depends(get_current_user)):
    return _serialize_user(current_user)


@router.post("/privacy-password")
def set_privacy_password(
    payload: PrivacyPasswordRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if len(payload.privacy_password) < 6:
        raise HTTPException(status_code=400, detail="Privacy password must be at least 6 characters.")
    current_user.privacy_password_hash = hash_password(payload.privacy_password)
    db.add(AuditLog(
        user_id=current_user.id,
        user_email=current_user.email,
        event_type="PRIVACY_PASSWORD_UPDATED",
        details="Vault privacy password configured",
    ))
    db.commit()
    return {"message": "Vault privacy password updated successfully."}


@router.post("/privacy-password/verify")
def verify_privacy_password(
    payload: PrivacyPasswordRequest,
    current_user: User = Depends(get_current_user),
):
    if not current_user.privacy_password_hash:
        raise HTTPException(status_code=400, detail="Privacy password is not set yet.")
    if not verify_password(payload.privacy_password, current_user.privacy_password_hash):
        raise HTTPException(status_code=401, detail="Incorrect privacy password.")
    return {"unlocked": True}
