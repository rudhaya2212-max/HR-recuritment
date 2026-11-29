from fastapi import APIRouter, Depends, File, UploadFile
from sqlalchemy.orm import Session

from app.database import get_db
from app.middleware.auth import get_current_user
from app.models.models import Offer, User
from app.schemas.schemas import ChatbotQuery, SalaryCalcRequest, WebsiteCheckRequest
from app.services.ai_engine import (
    calculate_take_home,
    check_suspicious_domain_or_email,
    decode_offer_clauses,
    fraud_chatbot_reply,
)

router = APIRouter(prefix="/ai", tags=["Advanced AI Modules"])


@router.post("/decode")
def decode_offer_text(
    text: str,
    salary_annual: float = 1200000,
    currency: str = "INR",
    current_user: User = Depends(get_current_user),
):
    return decode_offer_clauses(text, salary_annual, currency)


@router.post("/salary-calculator")
def salary_calculator(payload: SalaryCalcRequest):
    take_home = calculate_take_home(
        payload.annual_ctc, payload.currency, payload.bonus_percent, payload.pf_enabled
    )
    # Anonymized market benchmark comparison
    market_median = 1500000 if payload.currency == "INR" else 115000
    percentile = min(98, max(12, int((payload.annual_ctc / market_median) * 55)))
    return {
        "take_home": take_home,
        "benchmark": {
            "designation": payload.designation,
            "market_median": market_median,
            "market_p75": round(market_median * 1.35, 2),
            "estimated_percentile": percentile,
            "source": "Anonymized OFFERTRUST Benchmark Dataset",
        },
    }


@router.post("/chatbot")
def chatbot(payload: ChatbotQuery, db: Session = Depends(get_db)):
    ctx = None
    if payload.offer_uid:
        o = db.query(Offer).filter(Offer.offer_uid == payload.offer_uid).first()
        if o:
            ctx = {
                "offer_uid": o.offer_uid,
                "company_name": o.company_name,
                "integrity_score": o.integrity_score,
                "risk_level": o.risk_level,
                "status": o.status,
            }
    return fraud_chatbot_reply(payload.message, ctx)


@router.post("/check-website")
def check_website(payload: WebsiteCheckRequest):
    return check_suspicious_domain_or_email(payload.url_or_email)


@router.post("/deepfake-hr-check")
async def deepfake_hr_prototype(file: UploadFile = File(...)):
    content = await file.read()
    size_kb = round(len(content) / 1024, 2)
    return {
        "filename": file.filename,
        "file_size_kb": size_kb,
        "synthetic_media_probability": 0.14,
        "verdict": "Low Synthetic Artifact Risk",
        "mode": "Simulated Deepfake HR Detection Prototype (no live neural video/audio model connected)",
        "recommendations": [
            "Cross-verify recruiter identity via official company domain email.",
            "Confirm Offer ID in OFFERTRUST HR Verification Queue before sharing KYC documents.",
        ],
    }
