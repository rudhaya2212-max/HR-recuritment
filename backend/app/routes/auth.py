import random
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.middleware.auth import get_current_user
from app.models.models import AuditLog, Company, Notification, Offer, User
from app.schemas.schemas import (
    LoginRequest,
    OTPVerifyRequest,
    PrivacyPasswordRequest,
    RegisterRequest,
    TokenResponse,
)
from app.utils.security import (
    check_rate_limit,
    create_access_token,
    hash_password,
    verify_password,
)

router = APIRouter(prefix="/auth", tags=["Authentication & Security"])

# In-memory OTP store for prototype mode
_otp_store: dict[str, str] = {}


def _serialize_user(u: User) -> dict:
    return {
        "id": u.id,
        "email": u.email,
        "full_name": u.full_name,
        "role": u.role,
        "company_id": u.company_id,
        "phone": u.phone,
        "mfa_enabled": u.mfa_enabled,
        "has_privacy_password": bool(u.privacy_password_hash),
        "is_approved": u.is_approved,
    }


@router.post("/register", response_model=TokenResponse)
def register(payload: RegisterRequest, request: Request, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == payload.email).first():
        raise HTTPException(status_code=400, detail="Email is already registered")

    company_id = None
    if payload.role in ("hr", "company") and payload.company_name:
        domain = (payload.company_domain or payload.email.split("@")[-1]).lower()
        company = db.query(Company).filter(Company.domain == domain).first()
        if not company:
            company = Company(
                name=payload.company_name,
                domain=domain,
                domain_verified=False,
                trust_score=72.0,
            )
            db.add(company)
            db.flush()
        company_id = company.id

    user = User(
        email=payload.email,
        full_name=payload.full_name,
        password_hash=hash_password(payload.password),
        role=payload.role if payload.role in {"candidate", "hr", "company", "placement_officer", "admin"} else "candidate",
        company_id=company_id,
        phone=payload.phone,
        is_approved=True,
    )
    db.add(user)
    db.flush()
    db.add(
        AuditLog(
            user_id=user.id,
            user_email=user.email,
            event_type="USER_REGISTERED",
            ip_address=request.client.host if request.client else "127.0.0.1",
            details=f"Registered with role '{user.role}'",
        )
    )
    db.commit()
    db.refresh(user)

    token = create_access_token({"sub": user.email, "role": user.role})
    return {"access_token": token, "token_type": "bearer", "user": _serialize_user(user)}


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, request: Request, db: Session = Depends(get_db)):
    client_ip = request.client.host if request.client else "127.0.0.1"
    if not check_rate_limit(f"login:{client_ip}:{payload.email}", max_attempts=12, window_seconds=60):
        raise HTTPException(status_code=429, detail="Too many login attempts. Please wait 60 seconds.")

    user = db.query(User).filter(User.email == payload.email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        db.add(
            AuditLog(
                user_email=payload.email,
                event_type="LOGIN_FAILED",
                ip_address=client_ip,
                details="Invalid credentials",
                is_alert=True,
            )
        )
        db.commit()
        raise HTTPException(status_code=401, detail="Invalid email or password")

    db.add(
        AuditLog(
            user_id=user.id,
            user_email=user.email,
            event_type="LOGIN_SUCCESS",
            ip_address=client_ip,
            details="JWT issued",
        )
    )
    db.commit()

    token = create_access_token({"sub": user.email, "role": user.role})
    return {"access_token": token, "token_type": "bearer", "user": _serialize_user(user)}


@router.post("/otp/send")
def send_otp(email: str, request: Request):
    client_ip = request.client.host if request.client else "127.0.0.1"
    if not check_rate_limit(f"otp:{client_ip}:{email}", max_attempts=5, window_seconds=60):
        raise HTTPException(status_code=429, detail="OTP rate limit exceeded. Try again in 60s.")

    code = f"{random.randint(100000, 999999)}"
    _otp_store[email.lower()] = code
    return {
        "status": "sent",
        "simulated": settings.SIMULATE_EMAIL_OTP,
        "message": "Simulated Email OTP generated (prototype mode; no external SMTP server configured).",
        "demo_otp": code,
    }


@router.post("/otp/verify")
def verify_otp(payload: OTPVerifyRequest, db: Session = Depends(get_db)):
    expected = _otp_store.get(payload.email.lower())
    if payload.otp_code != "123456" and payload.otp_code != expected:
        raise HTTPException(status_code=400, detail="Invalid OTP code (hint: use generated demo OTP or 123456)")

    user = db.query(User).filter(User.email == payload.email).first()
    if user:
        user.mfa_enabled = True
        db.add(
            AuditLog(
                user_id=user.id,
                user_email=user.email,
                event_type="OTP_MFA_VERIFIED",
                details="OTP verification succeeded (Simulated Email OTP)",
            )
        )
        db.commit()
    return {"verified": True, "message": "OTP verified successfully"}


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
        raise HTTPException(status_code=400, detail="Privacy password must be at least 6 characters")
    current_user.privacy_password_hash = hash_password(payload.privacy_password)
    db.add(
        AuditLog(
            user_id=current_user.id,
            user_email=current_user.email,
            event_type="PRIVACY_PASSWORD_UPDATED",
            details="Separate vault privacy password updated",
        )
    )
    db.commit()
    return {"message": "Privacy password saved"}


@router.post("/privacy-password/verify")
def verify_privacy_password(
    payload: PrivacyPasswordRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not current_user.privacy_password_hash:
        raise HTTPException(status_code=400, detail="Privacy password not configured yet")
    ok = verify_password(payload.privacy_password, current_user.privacy_password_hash)
    if not ok:
        db.add(
            AuditLog(
                user_id=current_user.id,
                user_email=current_user.email,
                event_type="VAULT_UNLOCK_FAILED",
                details="Incorrect privacy password entered",
                is_alert=True,
            )
        )
        db.commit()
        raise HTTPException(status_code=401, detail="Incorrect privacy password")
    return {"unlocked": True}


@router.post("/mfa/toggle")
def toggle_mfa(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    current_user.mfa_enabled = not current_user.mfa_enabled
    db.commit()
    return {"mfa_enabled": current_user.mfa_enabled}


@router.get("/data-export")
def export_user_data(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    offers = db.query(Offer).filter(Offer.candidate_id == current_user.id).all()
    return {
        "user": _serialize_user(current_user),
        "offers_count": len(offers),
        "offers": [
            {
                "offer_uid": o.offer_uid,
                "company_name": o.company_name,
                "designation": o.designation,
                "status": o.status,
                "integrity_score": o.integrity_score,
            }
            for o in offers
        ],
    }


@router.post("/delete-request")
def request_account_deletion(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.add(
        AuditLog(
            user_id=current_user.id,
            user_email=current_user.email,
            event_type="DATA_DELETION_REQUESTED",
            details="User submitted GDPR/DPDP account deletion request",
        )
    )
    db.add(
        Notification(
            user_id=current_user.id,
            title="Data Deletion Request Logged",
            message="Your account & vault deletion request has been queued for compliance review.",
            category="security",
        )
    )
    db.commit()
    return {"status": "queued", "message": "Data deletion request logged in audit trail."}
