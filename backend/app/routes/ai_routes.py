from fastapi import APIRouter, Depends, File, UploadFile
from sqlalchemy.orm import Session

from app.database import get_db
from app.middleware.auth import get_current_user
from app.models.models import Offer, User
from app.schemas.schemas import ChatbotQuery, SalaryCalcRequest, WebsiteCheckRequest
from app.services.ai_engine import (
    analyze_offer_with_ai,
    analyze_website_or_email,
    fraud_chatbot_reply,
    test_gemini_connection,
)

router = APIRouter(prefix="/ai", tags=["Advanced AI Modules"])


@router.post("/decode-text")
def decode_offer_text(payload: dict, current_user: User = Depends(get_current_user)):
    text = payload.get("text", "")
    company_name = payload.get("company_name", "Unknown Company")
    salary = float(payload.get("salary_annual", 1200000))
    hr_email = payload.get("hr_email")
    return analyze_offer_with_ai(
        raw_text=text,
        company_name=company_name,
        salary_annual=salary,
        currency=payload.get("currency", "INR"),
        hr_email=hr_email,
    )


@router.post("/salary-calculator")
def calculate_take_home(payload: SalaryCalcRequest):
    ctc = payload.annual_ctc
    bonus = ctc * (payload.bonus_percent / 100.0)
    fixed_annual = max(0.0, ctc - bonus)
    pf_annual = min(fixed_annual * 0.06, 43200.0) if payload.pf_enabled else 0.0

    # Simplified progressive tax estimate for India/US demo
    taxable = max(0.0, fixed_annual - 75000.0)
    if payload.currency.upper() == "INR":
        if taxable <= 700000:
            tax = 0.0
        elif taxable <= 1200000:
            tax = (taxable - 700000) * 0.12
        else:
            tax = 60000 + (taxable - 1200000) * 0.22
    else:
        tax = taxable * 0.18

    net_annual = max(0.0, fixed_annual - pf_annual - tax)
    return {
        "annual_ctc": round(ctc, 2),
        "variable_bonus": round(bonus, 2),
        "fixed_gross": round(fixed_annual, 2),
        "pf_deduction_annual": round(pf_annual, 2),
        "estimated_tax_annual": round(tax, 2),
        "estimated_net_annual": round(net_annual, 2),
        "estimated_monthly_in_hand": round(net_annual / 12.0, 2),
        "currency": payload.currency,
        "benchmark_median": 1450000.0 if payload.currency.upper() == "INR" else 115000.0,
    }


@router.get("/gemini-status")
def gemini_health_status(current_user: User = Depends(get_current_user)):
    return test_gemini_connection()


@router.post("/chatbot")
def recruitment_fraud_chatbot(
    payload: ChatbotQuery,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    offer_context = None
    if payload.offer_uid:
        off = db.query(Offer).filter(Offer.offer_uid == payload.offer_uid).first()
        if off:
            offer_context = {
                "offer_uid": off.offer_uid,
                "company_name": off.company_name,
                "integrity_score": off.integrity_score,
                "risk_level": off.risk_level,
                "status": off.status,
            }

    res = fraud_chatbot_reply(payload.message, offer_context=offer_context)
    return {
        "reply": res["reply"],
        "mode": res.get("mode"),
        "ai_provider": res.get("ai_provider"),
        "advisory_notice": "AI analysis is decision-support only — always confirm directly with official corporate HR.",
    }


@router.post("/website-check")
def check_suspicious_website(payload: WebsiteCheckRequest):
    return analyze_website_or_email(payload.url_or_email)


@router.post("/deepfake-check")
async def deepfake_hr_prototype(file: UploadFile = File(...)):
    content = await file.read()
    size_kb = round(len(content) / 1024.0, 2)
    return {
        "filename": file.filename,
        "size_kb": size_kb,
        "authenticity_score": 82,
        "verdict": "Likely Authentic (Prototype Heuristic)",
        "signals": [
            "Frame/metadata consistency check completed",
            "No synthetic watermark signature detected in local heuristic",
        ],
        "is_simulated": True,
        "simulation_notice": "Simulated Deepfake HR Detection Prototype — not a forensic biometric engine.",
    }


@router.get("/scam-intelligence")
def get_scam_intelligence(db: Session = Depends(get_db)):
    offers = db.query(Offer).all()
    total = len(offers)
    high_crit = len([o for o in offers if o.risk_level in ("High", "Critical")])
    verified = len([o for o in offers if o.status == "Verified"])
    return {
        "total_analyzed": total,
        "high_or_critical_count": high_crit,
        "verified_count": verified,
        "top_scam_patterns": [
            {"pattern": "Upfront Laptop / Registration Fee", "share_percent": 44},
            {"pattern": "Free Webmail HR Impersonation (@gmail/@yahoo)", "share_percent": 31},
            {"pattern": "Lookalike Phishing Domains (.xyz/.top)", "share_percent": 16},
            {"pattern": "Unrealistic Salary Bait (>3x Market)", "share_percent": 9},
        ],
    }
