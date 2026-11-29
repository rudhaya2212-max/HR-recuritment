from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.middleware.auth import get_current_user
from app.models.models import AuditLog, Notification, Offer, User, VaultShare
from app.schemas.schemas import VaultShareAccess, VaultShareCreate
from app.utils.security import generate_secure_token, hash_password, verify_password

router = APIRouter(prefix="/security", tags=["Vault, Privacy & Audit Logs"])


@router.get("/vault")
def list_vault_offers(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    query = db.query(Offer).filter(Offer.in_vault == True)
    if current_user.role == "candidate":
        query = query.filter(Offer.candidate_id == current_user.id)
    offers = query.order_by(Offer.created_at.desc()).all()
    return [
        {
            "id": o.id,
            "offer_uid": o.offer_uid,
            "company_name": o.company_name,
            "designation": o.designation,
            "salary_annual": o.salary_annual,
            "currency": o.currency,
            "status": o.status,
            "integrity_score": o.integrity_score,
            "file_name": o.file_name,
            "file_hash_sha256": o.file_hash_sha256,
            "encrypted": True,
            "encryption_algorithm": "AES-256-GCM",
            "created_at": o.created_at.isoformat() if o.created_at else None,
        }
        for o in offers
    ]


@router.post("/vault/share")
def create_vault_share(
    payload: VaultShareCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    offer = db.query(Offer).filter(Offer.id == payload.offer_id).first()
    if not offer:
        raise HTTPException(status_code=404, detail="Offer not found")

    token = generate_secure_token(16)
    expires_at = datetime.utcnow() + timedelta(hours=max(1, min(168, payload.expires_hours)))
    share = VaultShare(
        offer_id=offer.id,
        share_token=token,
        access_password_hash=hash_password(payload.access_password),
        expires_at=expires_at,
        created_by=current_user.id,
    )
    db.add(share)
    db.add(
        AuditLog(
            user_id=current_user.id,
            user_email=current_user.email,
            event_type="VAULT_SHARE_CREATED",
            details=f"Created time-limited share link for {offer.offer_uid} (expires {expires_at.isoformat()})",
        )
    )
    db.commit()
    return {
        "share_token": token,
        "expires_at": expires_at.isoformat(),
        "offer_uid": offer.offer_uid,
    }


@router.post("/vault/share/{share_token}")
def access_vault_share(share_token: str, payload: VaultShareAccess, db: Session = Depends(get_db)):
    share = db.query(VaultShare).filter(VaultShare.share_token == share_token).first()
    if not share:
        raise HTTPException(status_code=404, detail="Share link not found")
    if share.expires_at < datetime.utcnow():
        raise HTTPException(status_code=410, detail="Share link has expired")
    if not verify_password(payload.access_password, share.access_password_hash):
        db.add(
            AuditLog(
                user_email="external-share-viewer",
                event_type="UNAUTHORIZED_SHARE_ATTEMPT",
                details=f"Invalid password on share token {share_token[:8]}...",
                is_alert=True,
            )
        )
        db.commit()
        raise HTTPException(status_code=401, detail="Invalid share password")

    offer = db.query(Offer).filter(Offer.id == share.offer_id).first()
    return {
        "offer_uid": offer.offer_uid,
        "company_name": offer.company_name,
        "designation": offer.designation,
        "salary_annual": offer.salary_annual,
        "currency": offer.currency,
        "status": offer.status,
        "integrity_score": offer.integrity_score,
        "expires_at": share.expires_at.isoformat(),
    }


@router.get("/audit-logs")
def get_audit_logs(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    query = db.query(AuditLog)
    if current_user.role != "admin":
        query = query.filter((AuditLog.user_id == current_user.id) | (AuditLog.is_alert == True))
    logs = query.order_by(AuditLog.created_at.desc()).limit(100).all()
    return [
        {
            "id": l.id,
            "user_email": l.user_email,
            "event_type": l.event_type,
            "ip_address": l.ip_address,
            "details": l.details,
            "is_alert": l.is_alert,
            "created_at": l.created_at.isoformat() if l.created_at else None,
        }
        for l in logs
    ]


@router.get("/notifications")
def get_notifications(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    items = (
        db.query(Notification)
        .filter((Notification.user_id == current_user.id) | (Notification.user_id == None))
        .order_by(Notification.created_at.desc())
        .limit(50)
        .all()
    )
    return [
        {
            "id": n.id,
            "title": n.title,
            "message": n.message,
            "category": n.category,
            "is_read": n.is_read,
            "created_at": n.created_at.isoformat() if n.created_at else None,
        }
        for n in items
    ]


@router.post("/notifications/{notif_id}/read")
def mark_notification_read(notif_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    notif = db.query(Notification).filter(Notification.id == notif_id).first()
    if notif:
        notif.is_read = True
        db.commit()
    return {"ok": True}
