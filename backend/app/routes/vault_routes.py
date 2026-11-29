from datetime import datetime, timedelta, timezone
import os
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.database import get_db
from app.middleware.auth import get_current_user
from app.models.models import AuditLog, Offer, User, VaultShare
from app.schemas.schemas import VaultShareAccess, VaultShareCreate
from app.utils.security import (
    decrypt_bytes_aes256_gcm,
    generate_secure_token,
    hash_password,
    verify_password,
)

router = APIRouter(prefix="/vault", tags=["Secure Offer Vault"])


@router.get("/offers")
def list_vault_offers(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    offers = (
        db.query(Offer)
        .filter(Offer.candidate_id == current_user.id, Offer.in_vault == True)
        .order_by(Offer.created_at.desc())
        .all()
    )
    return [
        {
            "id": o.id,
            "offer_uid": o.offer_uid,
            "company_name": o.company_name,
            "designation": o.designation,
            "status": o.status,
            "integrity_score": o.integrity_score,
            "file_name": o.file_name,
            "file_hash_sha256": o.file_hash_sha256,
            "encrypted": bool(o.encrypted_file_path),
            "created_at": o.created_at.isoformat() if o.created_at else None,
        }
        for o in offers
    ]


@router.get("/offers/{offer_id}/download")
def download_decrypted_offer(
    offer_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    offer = db.query(Offer).filter(Offer.id == offer_id).first()
    if not offer:
        raise HTTPException(status_code=404, detail="Offer not found")
    if offer.candidate_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Unauthorized vault access")

    db.add(AuditLog(
        user_id=current_user.id,
        user_email=current_user.email,
        event_type="VAULT_DOCUMENT_DECRYPTED",
        details=f"Decrypted {offer.offer_uid} via AES-256-GCM",
    ))
    db.commit()

    if offer.encrypted_file_path and os.path.exists(offer.encrypted_file_path):
        with open(offer.encrypted_file_path, "rb") as f:
            encrypted_blob = f.read()
        plaintext = decrypt_bytes_aes256_gcm(encrypted_blob)
    else:
        plaintext = (offer.ocr_raw_text or f"OFFERTRUST Verified Record: {offer.offer_uid}").encode("utf-8")

    return Response(
        content=plaintext,
        media_type="application/octet-stream",
        headers={"Content-Disposition": f'attachment; filename="{offer.file_name or offer.offer_uid + ".txt"}"'},
    )


@router.post("/share")
def create_vault_share(
    payload: VaultShareCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    offer = db.query(Offer).filter(Offer.id == payload.offer_id).first()
    if not offer or (offer.candidate_id != current_user.id and current_user.role != "admin"):
        raise HTTPException(status_code=404, detail="Offer not found in your vault")

    token = generate_secure_token(16)
    expires_at = datetime.now(timezone.utc).replace(tzinfo=None) + timedelta(hours=max(1, min(payload.expires_hours, 168)))
    share = VaultShare(
        offer_id=offer.id,
        share_token=token,
        access_password_hash=hash_password(payload.access_password),
        expires_at=expires_at,
        created_by=current_user.id,
    )
    db.add(share)
    db.add(AuditLog(
        user_id=current_user.id,
        user_email=current_user.email,
        event_type="VAULT_SHARE_CREATED",
        details=f"Created time-limited share link for {offer.offer_uid} (expires {expires_at.isoformat()})",
    ))
    db.commit()
    return {
        "share_token": token,
        "expires_at": expires_at.isoformat(),
    }


@router.post("/share/{share_token}")
def access_vault_share(
    share_token: str,
    payload: VaultShareAccess,
    db: Session = Depends(get_db),
):
    share = db.query(VaultShare).filter(VaultShare.share_token == share_token).first()
    if not share:
        raise HTTPException(status_code=404, detail="Share link not found")
    if datetime.now(timezone.utc).replace(tzinfo=None) > share.expires_at:
        raise HTTPException(status_code=410, detail="Share link has expired")
    if not verify_password(payload.access_password, share.access_password_hash):
        raise HTTPException(status_code=401, detail="Invalid share password")

    offer = db.query(Offer).filter(Offer.id == share.offer_id).first()
    return {
        "offer_uid": offer.offer_uid,
        "company_name": offer.company_name,
        "designation": offer.designation,
        "status": offer.status,
        "integrity_score": offer.integrity_score,
        "file_hash_sha256": offer.file_hash_sha256,
        "expires_at": share.expires_at.isoformat(),
    }


@router.get("/export-my-data")
def export_user_data(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    offers = db.query(Offer).filter(Offer.candidate_id == current_user.id).all()
    logs = db.query(AuditLog).filter(AuditLog.user_id == current_user.id).all()
    return {
        "user": {"email": current_user.email, "full_name": current_user.full_name, "role": current_user.role},
        "offers": [{"offer_uid": o.offer_uid, "company": o.company_name, "status": o.status} for o in offers],
        "audit_logs_count": len(logs),
        "exported_at": datetime.utcnow().isoformat(),
    }
