import json
import os
import random
from typing import List, Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.middleware.auth import get_current_user, require_roles
from app.models.models import AuditLog, Company, Notification, Offer, OfferRevision, User
from app.schemas.schemas import OfferCreateManual, OfferStatusUpdate
from app.services.ai_engine import analyze_offer_risk, decode_offer_clauses
from app.services.ocr_service import extract_text_and_metadata, parse_offer_fields
from app.services.qr_service import generate_qr_data_uri
from app.utils.security import compute_sha256, encrypt_bytes_aes256_gcm, generate_secure_token

router = APIRouter(prefix="/offers", tags=["Offers, OCR & Verification"])


def _serialize_offer(o: Offer, include_sensitive: bool = True) -> dict:
    qr_data_uri = generate_qr_data_uri(o.offer_uid, o.qr_token) if o.qr_token else None
    base = {
        "id": o.id,
        "offer_uid": o.offer_uid,
        "company_name": o.company_name,
        "designation": o.designation,
        "status": o.status,
        "integrity_score": o.integrity_score,
        "risk_level": o.risk_level,
        "is_duplicate": o.is_duplicate,
        "duplicate_of_uid": o.duplicate_of_uid,
        "revision_number": o.revision_number,
        "qr_token": o.qr_token,
        "qr_data_uri": qr_data_uri,
        "file_hash_sha256": o.file_hash_sha256,
        "created_at": o.created_at.isoformat() if o.created_at else None,
        "revisions": [
            {
                "revision_number": r.revision_number,
                "action": r.action,
                "actor_email": r.actor_email,
                "notes": r.notes,
                "created_at": r.created_at.isoformat() if r.created_at else None,
            }
            for r in (o.revisions or [])
        ],
    }
    if include_sensitive:
        base.update({
            "candidate_id": o.candidate_id,
            "candidate_name": o.candidate_name,
            "salary_annual": o.salary_annual,
            "currency": o.currency,
            "joining_date": o.joining_date,
            "expiry_date": o.expiry_date,
            "hr_email": o.hr_email,
            "hr_name": o.hr_name,
            "file_name": o.file_name,
            "ocr_raw_text": o.ocr_raw_text,
            "ocr_engine_mode": o.ocr_engine_mode,
            "risk_explanations": json.loads(o.risk_explanations_json) if o.risk_explanations_json else [],
            "ai_decoder": json.loads(o.ai_decoder_json) if o.ai_decoder_json else {},
            "in_vault": o.in_vault,
        })
    return base


@router.post("/upload")
async def upload_and_analyze_offer(
    file: UploadFile = File(...),
    save_to_vault: bool = Form(True),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded file is empty")

    file_hash = compute_sha256(content)
    existing_dup = db.query(Offer).filter(Offer.file_hash_sha256 == file_hash).first()
    is_duplicate = existing_dup is not None

    # Encrypt and store file using AES-256-GCM
    encrypted_blob = encrypt_bytes_aes256_gcm(content)
    offer_uid = f"OT-2026-{random.randint(1000, 9999)}"
    enc_filename = f"{offer_uid}_{file.filename}.enc"
    enc_path = os.path.join(settings.UPLOAD_DIR, enc_filename)
    with open(enc_path, "wb") as f:
        f.write(encrypted_blob)

    # OCR Extraction
    raw_text, ocr_mode, metadata = extract_text_and_metadata(content, file.filename or "offer.pdf")
    parsed = parse_offer_fields(raw_text, file.filename or "")

    # Match company if registered
    hr_domain = parsed["hr_email"].split("@")[-1].lower() if "@" in parsed["hr_email"] else ""
    company = db.query(Company).filter(Company.domain == hr_domain).first()

    ai_result = analyze_offer_risk(
        company_name=parsed["company_name"],
        hr_email=parsed["hr_email"],
        salary_annual=parsed["salary_annual"],
        currency=parsed["currency"],
        raw_text=raw_text,
        metadata=metadata,
        company_domain_verified=bool(company and company.domain_verified),
        company_blacklisted=bool(company and company.is_blacklisted),
        is_duplicate=is_duplicate,
    )
    decoder = decode_offer_clauses(raw_text, parsed["salary_annual"], parsed["currency"])

    offer = Offer(
        offer_uid=offer_uid,
        candidate_id=current_user.id if current_user.role == "candidate" else None,
        company_id=company.id if company else None,
        hr_id=current_user.id if current_user.role in ("hr", "company") else None,
        company_name=parsed["company_name"],
        candidate_name=parsed["candidate_name"] or current_user.full_name,
        designation=parsed["designation"],
        salary_annual=parsed["salary_annual"],
        currency=parsed["currency"],
        joining_date=parsed["joining_date"],
        expiry_date=parsed["expiry_date"],
        hr_email=parsed["hr_email"],
        hr_name=parsed["hr_name"],
        file_name=file.filename,
        file_hash_sha256=file_hash,
        encrypted_file_path=enc_path,
        ocr_raw_text=raw_text,
        ocr_engine_mode=ocr_mode,
        integrity_score=ai_result["integrity_score"],
        risk_level=ai_result["risk_level"],
        risk_explanations_json=json.dumps(ai_result["indicators"]),
        ai_decoder_json=json.dumps(decoder),
        status="Pending Verification" if ai_result["risk_level"] != "Critical" else "Flagged High Risk",
        is_duplicate=is_duplicate,
        duplicate_of_uid=existing_dup.offer_uid if existing_dup else None,
        in_vault=save_to_vault,
        qr_token=generate_secure_token(12),
        revision_number=1,
    )
    db.add(offer)
    db.flush()

    db.add(
        OfferRevision(
            offer_id=offer.id,
            revision_number=1,
            action="Uploaded, Encrypted (AES-256-GCM) & AI Analyzed",
            actor_email=current_user.email,
            notes=f"OCR Mode: {ocr_mode} | Integrity Score: {offer.integrity_score}/100",
        )
    )
    db.add(
        AuditLog(
            user_id=current_user.id,
            user_email=current_user.email,
            event_type="OFFER_UPLOADED",
            details=f"Offer {offer.offer_uid} uploaded ({file.filename}), SHA-256={file_hash[:16]}...",
            is_alert=(ai_result["risk_level"] in ("High", "Critical")),
        )
    )
    db.add(
        Notification(
            user_id=current_user.id,
            title=f"Offer {offer.offer_uid} Analyzed",
            message=f"Integrity Score: {offer.integrity_score}/100 ({offer.risk_level} Risk). Awaiting HR confirmation.",
            category="verification",
        )
    )
    db.commit()
    db.refresh(offer)
    return _serialize_offer(offer)


@router.post("/manual")
def create_manual_offer(
    payload: OfferCreateManual,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    raw_text = payload.offer_text or (
        f"Offer Letter from {payload.company_name} for {payload.candidate_name} "
        f"as {payload.designation} at {payload.currency} {payload.salary_annual}."
    )
    file_hash = compute_sha256(raw_text.encode("utf-8"))
    existing_dup = db.query(Offer).filter(Offer.file_hash_sha256 == file_hash).first()

    hr_domain = payload.hr_email.split("@")[-1].lower() if payload.hr_email and "@" in payload.hr_email else ""
    company = db.query(Company).filter(Company.domain == hr_domain).first() if hr_domain else None

    ai_result = analyze_offer_risk(
        company_name=payload.company_name,
        hr_email=payload.hr_email,
        salary_annual=payload.salary_annual,
        currency=payload.currency,
        raw_text=raw_text,
        metadata={},
        company_domain_verified=bool(company and company.domain_verified),
        company_blacklisted=bool(company and company.is_blacklisted),
        is_duplicate=existing_dup is not None,
    )
    decoder = decode_offer_clauses(raw_text, payload.salary_annual, payload.currency)
    offer_uid = f"OT-2026-{random.randint(1000, 9999)}"

    offer = Offer(
        offer_uid=offer_uid,
        candidate_id=current_user.id if current_user.role == "candidate" else None,
        company_id=company.id if company else current_user.company_id,
        hr_id=current_user.id if current_user.role in ("hr", "company") else None,
        company_name=payload.company_name,
        candidate_name=payload.candidate_name,
        designation=payload.designation,
        salary_annual=payload.salary_annual,
        currency=payload.currency,
        joining_date=payload.joining_date,
        expiry_date=payload.expiry_date,
        hr_email=payload.hr_email,
        hr_name=payload.hr_name,
        file_name="manual_entry.txt",
        file_hash_sha256=file_hash,
        ocr_raw_text=raw_text,
        ocr_engine_mode="manual-entry",
        integrity_score=ai_result["integrity_score"],
        risk_level=ai_result["risk_level"],
        risk_explanations_json=json.dumps(ai_result["indicators"]),
        ai_decoder_json=json.dumps(decoder),
        status="Verified" if current_user.role in ("hr", "company") else "Pending Verification",
        is_duplicate=existing_dup is not None,
        duplicate_of_uid=existing_dup.offer_uid if existing_dup else None,
        in_vault=True,
        qr_token=generate_secure_token(12),
        revision_number=1,
    )
    db.add(offer)
    db.flush()
    db.add(
        OfferRevision(
            offer_id=offer.id,
            revision_number=1,
            action="Created Offer Record",
            actor_email=current_user.email,
            notes="Offer created and analyzed by AI engine.",
        )
    )
    db.commit()
    db.refresh(offer)
    return _serialize_offer(offer)


@router.get("/")
def list_offers(
    status_filter: Optional[str] = None,
    risk_filter: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Offer)
    if current_user.role == "candidate":
        query = query.filter(Offer.candidate_id == current_user.id)
    if status_filter:
        query = query.filter(Offer.status == status_filter)
    if risk_filter:
        query = query.filter(Offer.risk_level == risk_filter)
    offers = query.order_by(Offer.created_at.desc()).all()
    return [_serialize_offer(o) for o in offers]


@router.get("/qr-verify")
def public_qr_verify(uid: str, token: Optional[str] = None, db: Session = Depends(get_db)):
    """
    Public QR verification endpoint.
    NEVER exposes confidential candidate information (salary, candidate name, personal email).
    """
    offer = db.query(Offer).filter(Offer.offer_uid == uid).first()
    if not offer:
        raise HTTPException(status_code=404, detail="Offer ID not found in OFFERTRUST registry")

    token_valid = True if not token else (offer.qr_token == token)
    return {
        "offer_uid": offer.offer_uid,
        "company_name": offer.company_name,
        "designation": offer.designation,
        "status": offer.status,
        "integrity_score": offer.integrity_score,
        "risk_level": offer.risk_level,
        "file_hash_sha256": offer.file_hash_sha256,
        "token_valid": token_valid,
        "revision_number": offer.revision_number,
        "privacy_notice": "Confidential candidate details (name, compensation, contact) are redacted on public QR verification.",
        "revisions": [
            {
                "revision_number": r.revision_number,
                "action": r.action,
                "created_at": r.created_at.isoformat() if r.created_at else None,
            }
            for r in offer.revisions
        ],
    }


@router.get("/{offer_uid}")
def get_offer(offer_uid: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    offer = db.query(Offer).filter(Offer.offer_uid == offer_uid).first()
    if not offer:
        raise HTTPException(status_code=404, detail="Offer not found")
    return _serialize_offer(offer)


@router.patch("/{offer_uid}/status")
def update_offer_status(
    offer_uid: str,
    payload: OfferStatusUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    offer = db.query(Offer).filter(Offer.offer_uid == offer_uid).first()
    if not offer:
        raise HTTPException(status_code=404, detail="Offer not found")

    if payload.status in ("Verified", "HR Confirmed", "Rejected", "Withdrawn") and current_user.role not in ("hr", "company", "admin"):
        raise HTTPException(status_code=403, detail="Only verified HR, Company, or Admin users can confirm/reject/withdraw offers.")

    offer.status = payload.status
    offer.revision_number += 1
    if current_user.role in ("hr", "company"):
        offer.hr_id = current_user.id

    db.add(
        OfferRevision(
            offer_id=offer.id,
            revision_number=offer.revision_number,
            action=f"Status -> {payload.status}",
            actor_email=current_user.email,
            notes=payload.notes or f"Updated by {current_user.role}",
        )
    )
    db.add(
        AuditLog(
            user_id=current_user.id,
            user_email=current_user.email,
            event_type="OFFER_STATUS_UPDATED",
            details=f"Offer {offer.offer_uid} changed to '{payload.status}'",
        )
    )
    if offer.candidate_id:
        db.add(
            Notification(
                user_id=offer.candidate_id,
                title=f"Offer {offer.offer_uid} {payload.status}",
                message=f"{offer.company_name} offer status updated to {payload.status}.",
                category="verification",
            )
        )
    db.commit()
    db.refresh(offer)
    return _serialize_offer(offer)


@router.post("/bulk-verify")
def bulk_verify_offers(
    offer_uids: List[str],
    status: str = "Verified",
    current_user: User = Depends(require_roles(["hr", "company", "admin"])),
    db: Session = Depends(get_db),
):
    updated = []
    for uid in offer_uids:
        offer = db.query(Offer).filter(Offer.offer_uid == uid).first()
        if offer:
            offer.status = status
            offer.revision_number += 1
            db.add(
                OfferRevision(
                    offer_id=offer.id,
                    revision_number=offer.revision_number,
                    action=f"Bulk Status -> {status}",
                    actor_email=current_user.email,
                    notes="Processed via HR Bulk Verification Queue",
                )
            )
            updated.append(uid)
    db.commit()
    return {"updated_count": len(updated), "updated_uids": updated}
