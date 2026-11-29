import json
import os
from typing import List, Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload

from app.config import settings
from app.database import get_db
from app.middleware.auth import get_current_user, require_roles
from app.models.models import AuditLog, Company, Notification, Offer, OfferRevision, User
from app.schemas.schemas import OfferCreateManual, OfferStatusUpdate
from app.services.ai_engine import analyze_offer_with_ai
from app.services.ocr_service import extract_text_and_metadata, parse_offer_fields
from app.services.qr_service import generate_qr_base64
from app.utils.security import compute_sha256, encrypt_bytes_aes256_gcm, generate_secure_token

router = APIRouter(prefix="/offers", tags=["Offers & Verification"])

ALLOWED_OFFER_EXTENSIONS = {".pdf", ".png", ".jpg", ".jpeg", ".webp", ".txt"}
MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB
ALLOWED_STATUS_VALUES = {
    "Pending Verification",
    "AI Analyzed",
    "HR Confirmed",
    "Verified",
    "Rejected",
    "Withdrawn",
    "Accepted",
}


def _serialize_offer(offer: Offer, include_qr_image: bool = False) -> dict:
    qr_url = f"{settings.FRONTEND_URL}/qr-verify/{offer.qr_token}"
    data = {
        "id": offer.id,
        "offer_uid": offer.offer_uid,
        "candidate_id": offer.candidate_id,
        "company_id": offer.company_id,
        "company_name": offer.company_name,
        "candidate_name": offer.candidate_name,
        "designation": offer.designation,
        "salary_annual": offer.salary_annual,
        "currency": offer.currency,
        "joining_date": offer.joining_date,
        "expiry_date": offer.expiry_date,
        "hr_email": offer.hr_email,
        "hr_name": offer.hr_name,
        "file_name": offer.file_name,
        "file_hash_sha256": offer.file_hash_sha256,
        "ocr_raw_text": offer.ocr_raw_text,
        "ocr_engine_mode": offer.ocr_engine_mode,
        "integrity_score": offer.integrity_score,
        "risk_level": offer.risk_level,
        "risk_explanations": json.loads(offer.risk_explanations_json) if offer.risk_explanations_json else [],
        "ai_decoder": json.loads(offer.ai_decoder_json) if offer.ai_decoder_json else {},
        "status": offer.status,
        "is_duplicate": offer.is_duplicate,
        "duplicate_of_uid": offer.duplicate_of_uid,
        "in_vault": offer.in_vault,
        "qr_token": offer.qr_token,
        "qr_verify_url": qr_url,
        "revision_number": offer.revision_number,
        "created_at": offer.created_at.isoformat() if offer.created_at else None,
        "revisions": [
            {
                "revision_number": r.revision_number,
                "action": r.action,
                "actor_email": r.actor_email,
                "notes": r.notes,
                "created_at": r.created_at.isoformat() if r.created_at else None,
            }
            for r in (offer.revisions or [])
        ],
    }
    if include_qr_image and offer.qr_token:
        data["qr_image_base64"] = generate_qr_base64(qr_url)
    return data


@router.get("")
def list_offers(
    risk_level: Optional[str] = None,
    status_filter: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(Offer).options(joinedload(Offer.revisions))
    if current_user.role == "candidate":
        q = q.filter(Offer.candidate_id == current_user.id)
    elif current_user.role in ("hr", "company") and current_user.company_id:
        q = q.filter(Offer.company_id == current_user.company_id)

    if risk_level:
        q = q.filter(Offer.risk_level == risk_level)
    if status_filter:
        q = q.filter(Offer.status == status_filter)

    offers = q.order_by(Offer.created_at.desc()).all()
    return [_serialize_offer(o) for o in offers]


@router.post("/upload")
async def upload_and_analyze_offer(
    file: UploadFile = File(...),
    company_name: Optional[str] = Form(None),
    designation: Optional[str] = Form(None),
    salary_annual: Optional[float] = Form(None),
    hr_email: Optional[str] = Form(None),
    store_in_vault: bool = Form(True),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    filename = file.filename or "offer.pdf"
    ext = os.path.splitext(filename.lower())[1]
    if ext not in ALLOWED_OFFER_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type '{ext}'. Allowed: {', '.join(sorted(ALLOWED_OFFER_EXTENSIONS))}.",
        )

    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(content) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="Uploaded file exceeds 10 MB size limit.")

    # 1. SHA-256 hash & duplicate detection
    sha256_hash = compute_sha256(content)
    existing = db.query(Offer).filter(Offer.file_hash_sha256 == sha256_hash).first()
    is_duplicate = existing is not None
    duplicate_of_uid = existing.offer_uid if existing else None

    # 2. OCR & Metadata Extraction
    raw_text, engine_mode, pdf_metadata = extract_text_and_metadata(content, file.filename or "offer.pdf")
    fields = parse_offer_fields(raw_text, file.filename or "offer.pdf")

    final_company = (company_name or fields.get("company_name") or "Unknown Company").strip()
    final_designation = (designation or fields.get("designation") or "Software Engineer").strip()
    final_salary = float(salary_annual if salary_annual is not None else fields.get("salary_annual", 1200000.0))
    final_hr_email = (hr_email or fields.get("hr_email") or "").strip() or None

    # 3. Match company in DB
    comp = db.query(Company).filter(Company.name.ilike(f"%{final_company}%")).first()
    if not comp and final_hr_email and "@" in final_hr_email:
        dom = final_hr_email.split("@", 1)[1].lower()
        comp = db.query(Company).filter(Company.domain == dom).first()

    # 4. AI Risk Analysis
    ai_res = analyze_offer_with_ai(
        raw_text=raw_text,
        company_name=final_company,
        salary_annual=final_salary,
        currency=fields.get("currency", "INR"),
        hr_email=final_hr_email,
        pdf_metadata=pdf_metadata,
        company_domain_verified=comp.domain_verified if comp else False,
        company_blacklisted=comp.is_blacklisted if comp else False,
        is_duplicate=is_duplicate,
    )

    # 5. AES-256-GCM Encrypted Storage
    offer_uid = f"OT-2026-{generate_secure_token(3).upper()}"
    enc_filename = f"{offer_uid}.enc"
    enc_path = os.path.join(settings.UPLOAD_DIR, enc_filename)
    encrypted_blob = encrypt_bytes_aes256_gcm(content)
    with open(enc_path, "wb") as f_out:
        f_out.write(encrypted_blob)

    initial_status = "Pending Verification"
    if ai_res["risk_level"] == "Critical":
        initial_status = "AI Flagged - High Risk"

    offer = Offer(
        offer_uid=offer_uid,
        candidate_id=current_user.id if current_user.role == "candidate" else None,
        company_id=comp.id if comp else None,
        hr_id=current_user.id if current_user.role in ("hr", "company") else None,
        company_name=final_company,
        candidate_name=fields.get("candidate_name") or current_user.full_name,
        designation=final_designation,
        salary_annual=final_salary,
        currency=fields.get("currency", "INR"),
        joining_date=fields.get("joining_date"),
        expiry_date=fields.get("expiry_date"),
        hr_email=final_hr_email,
        hr_name=fields.get("hr_name"),
        file_name=file.filename,
        file_hash_sha256=sha256_hash,
        encrypted_file_path=enc_path,
        ocr_raw_text=raw_text,
        ocr_engine_mode=engine_mode,
        integrity_score=ai_res["integrity_score"],
        risk_level=ai_res["risk_level"],
        risk_explanations_json=json.dumps(ai_res["risk_explanations"]),
        ai_decoder_json=json.dumps(ai_res["ai_decoder"]),
        status=initial_status,
        is_duplicate=is_duplicate,
        duplicate_of_uid=duplicate_of_uid,
        in_vault=store_in_vault,
        qr_token=generate_secure_token(12),
        revision_number=1,
    )
    db.add(offer)
    db.flush()

    db.add(OfferRevision(
        offer_id=offer.id,
        revision_number=1,
        action="Uploaded & AI Analyzed",
        actor_email=current_user.email,
        notes=f"Integrity Score: {ai_res['integrity_score']}/100 ({ai_res['risk_level']} Risk). Encrypted via AES-256-GCM.",
    ))
    db.add(AuditLog(
        user_id=current_user.id,
        user_email=current_user.email,
        event_type="OFFER_UPLOADED",
        details=f"Offer {offer_uid} uploaded, SHA-256={sha256_hash[:12]}..., Risk={ai_res['risk_level']}",
        is_alert=ai_res["risk_level"] in ("High", "Critical"),
    ))
    db.add(Notification(
        user_id=current_user.id,
        title=f"Offer {offer_uid} Analyzed",
        message=f"Integrity Score: {ai_res['integrity_score']}/100 ({ai_res['risk_level']} Risk). Awaiting official HR confirmation.",
        category="verification" if ai_res["risk_level"] in ("Low", "Medium") else "security",
    ))
    db.commit()
    db.refresh(offer)

    return _serialize_offer(offer, include_qr_image=True)


@router.post("/create-manual")
def create_manual_offer(
    payload: OfferCreateManual,
    current_user: User = Depends(require_roles(["hr", "company", "admin"])),
    db: Session = Depends(get_db),
):
    offer_uid = f"OT-2026-{generate_secure_token(3).upper()}"
    raw_text = payload.offer_text or (
        f"Official Offer from {payload.company_name} to {payload.candidate_name} "
        f"for {payload.designation} with CTC {payload.currency} {payload.salary_annual}."
    )
    ai_res = analyze_offer_with_ai(
        raw_text=raw_text,
        company_name=payload.company_name,
        salary_annual=payload.salary_annual,
        currency=payload.currency,
        hr_email=payload.hr_email or current_user.email,
        company_domain_verified=True,
    )
    offer = Offer(
        offer_uid=offer_uid,
        company_id=current_user.company_id,
        hr_id=current_user.id,
        company_name=payload.company_name,
        candidate_name=payload.candidate_name,
        designation=payload.designation,
        salary_annual=payload.salary_annual,
        currency=payload.currency,
        joining_date=payload.joining_date or "2026-07-01",
        expiry_date=payload.expiry_date or "2026-12-31",
        hr_email=payload.hr_email or current_user.email,
        hr_name=payload.hr_name or current_user.full_name,
        file_name=f"{offer_uid}_issued.txt",
        file_hash_sha256=compute_sha256(raw_text.encode("utf-8")),
        ocr_raw_text=raw_text,
        ocr_engine_mode="HR Direct Issue",
        integrity_score=ai_res["integrity_score"],
        risk_level=ai_res["risk_level"],
        risk_explanations_json=json.dumps(ai_res["risk_explanations"]),
        ai_decoder_json=json.dumps(ai_res["ai_decoder"]),
        status="Verified",
        qr_token=generate_secure_token(12),
    )
    db.add(offer)
    db.flush()
    db.add(OfferRevision(
        offer_id=offer.id,
        revision_number=1,
        action="HR Issued & Verified",
        actor_email=current_user.email,
        notes="Created directly via HR Portal.",
    ))
    db.commit()
    db.refresh(offer)
    return _serialize_offer(offer, include_qr_image=True)


@router.get("/{offer_uid}")
def get_offer(
    offer_uid: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    offer = (
        db.query(Offer)
        .options(joinedload(Offer.revisions))
        .filter(Offer.offer_uid == offer_uid)
        .first()
    )
    if not offer:
        raise HTTPException(status_code=404, detail="Offer not found")
    if current_user.role == "candidate" and offer.candidate_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to access another candidate's offer.")
    return _serialize_offer(offer, include_qr_image=True)


@router.patch("/{offer_uid}/status")
def update_offer_status(
    offer_uid: str,
    payload: OfferStatusUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.status not in ALLOWED_STATUS_VALUES:
        raise HTTPException(status_code=400, detail=f"Invalid offer status '{payload.status}'.")

    offer = db.query(Offer).filter(Offer.offer_uid == offer_uid).first()
    if not offer:
        raise HTTPException(status_code=404, detail="Offer not found")

    if payload.status in ("Verified", "HR Confirmed", "Rejected", "Withdrawn") and current_user.role not in ("hr", "company", "admin"):
        raise HTTPException(status_code=403, detail="Only HR, Company, or Admin can confirm/reject/withdraw offers.")
    if current_user.role == "candidate" and offer.candidate_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to modify another candidate's offer.")

    offer.status = payload.status
    offer.revision_number += 1
    db.add(OfferRevision(
        offer_id=offer.id,
        revision_number=offer.revision_number,
        action=f"Status -> {payload.status}",
        actor_email=current_user.email,
        notes=payload.notes or "",
    ))
    db.add(AuditLog(
        user_id=current_user.id,
        user_email=current_user.email,
        event_type="OFFER_STATUS_CHANGED",
        details=f"Offer {offer.offer_uid} updated to {payload.status}",
    ))
    if offer.candidate_id:
        db.add(Notification(
            user_id=offer.candidate_id,
            title=f"Offer {offer.offer_uid} Status Updated",
            message=f"Status is now '{payload.status}' (updated by {current_user.email}).",
            category="verification",
        ))
    db.commit()
    db.refresh(offer)
    return _serialize_offer(offer, include_qr_image=True)


@router.post("/bulk-verify")
def bulk_verify_offers(
    offer_uids: List[str],
    current_user: User = Depends(require_roles(["hr", "company", "admin"])),
    db: Session = Depends(get_db),
):
    updated = []
    for uid in offer_uids:
        offer = db.query(Offer).filter(Offer.offer_uid == uid).first()
        if offer:
            offer.status = "Verified"
            offer.revision_number += 1
            db.add(OfferRevision(
                offer_id=offer.id,
                revision_number=offer.revision_number,
                action="Bulk HR Verified",
                actor_email=current_user.email,
                notes="Verified via HR bulk verification queue.",
            ))
            updated.append(uid)
    db.commit()
    return {"verified_count": len(updated), "verified_uids": updated}


@router.get("/public/qr/{qr_token}")
def public_qr_verify(qr_token: str, db: Session = Depends(get_db)):
    """
    Public QR verification endpoint.
    NEVER exposes confidential candidate information (no candidate name, email, or salary).
    """
    offer = (
        db.query(Offer)
        .options(joinedload(Offer.revisions))
        .filter(or_(Offer.qr_token == qr_token, Offer.offer_uid == qr_token))
        .first()
    )
    if not offer:
        raise HTTPException(status_code=404, detail="Invalid or unknown QR verification token.")

    return {
        "offer_uid": offer.offer_uid,
        "company_name": offer.company_name,
        "designation": offer.designation,
        "status": offer.status,
        "integrity_score": offer.integrity_score,
        "risk_level": offer.risk_level,
        "file_hash_sha256": offer.file_hash_sha256,
        "revision_number": offer.revision_number,
        "privacy_notice": "Confidential candidate details (name, salary, personal contact) are redacted on public QR verification.",
        "revisions": [
            {
                "revision_number": r.revision_number,
                "action": r.action,
                "created_at": r.created_at.isoformat() if r.created_at else None,
            }
            for r in (offer.revisions or [])
        ],
    }
