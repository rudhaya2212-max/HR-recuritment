import logging
import os
import re
from typing import Any, Dict, List, Optional

from app.config import settings

logger = logging.getLogger("offertrust.ai")

try:
    from google import genai
    from google.genai import types as genai_types
except Exception:
    genai = None
    genai_types = None

SUPPORTED_GEMINI_MODELS = [
    settings.GEMINI_MODEL,
    "gemini-3-flash-preview",
    "gemini-flash-latest",
    "gemini-3.1-flash-lite-preview",
]

try:
    import numpy as np
    from sklearn.ensemble import IsolationForest

    _TRAIN_SALARIES = np.array(
        [[450000], [600000], [850000], [1000000], [1200000], [1500000], [1800000], [2200000], [2800000], [3500000]]
    )
    _SALARY_MODEL = IsolationForest(contamination=0.1, random_state=42)
    _SALARY_MODEL.fit(_TRAIN_SALARIES)
except Exception:
    _SALARY_MODEL = None

FREE_EMAIL_DOMAINS = {"gmail.com", "yahoo.com", "hotmail.com", "outlook.com", "protonmail.com", "rediffmail.com"}
SUSPICIOUS_TLDS = {".xyz", ".top", ".tk", ".ml", ".ga", ".cf", ".work", ".click"}
SCAM_KEYWORDS = [
    "registration fee",
    "security deposit",
    "pay upfront",
    "processing fee",
    "wire transfer",
    "telegram",
    "whatsapp only",
    "urgent payment",
    "training fee",
    "laptop deposit",
]


def analyze_offer_risk(
    company_name: str,
    hr_email: Optional[str],
    salary_annual: float,
    currency: str,
    raw_text: str,
    metadata: Dict[str, Any],
    company_domain_verified: bool = False,
    company_blacklisted: bool = False,
    is_duplicate: bool = False,
) -> Dict[str, Any]:
    """
    Computes Integrity Score (0-100), risk category (Low/Medium/High/Critical),
    and human-readable explanations for every risk indicator.
    Note: AI analysis assists verification and NEVER replaces official HR confirmation.
    """
    score = 92
    indicators: List[Dict[str, str]] = []
    text_lower = (raw_text or "").lower()
    email_lower = (hr_email or "").lower().strip()

    # 1. Blacklist check
    if company_blacklisted:
        score -= 55
        indicators.append({
            "code": "BLACKLISTED_ENTITY",
            "severity": "Critical",
            "title": "Entity Flagged in Admin Blacklist",
            "explanation": f"{company_name} has been flagged in the verified fraud registry after human review.",
        })

    # 2. Email & Domain checks
    domain = email_lower.split("@")[-1] if "@" in email_lower else ""
    if not domain:
        score -= 18
        indicators.append({
            "code": "MISSING_HR_EMAIL",
            "severity": "High",
            "title": "Missing Official HR Email",
            "explanation": "No verifiable HR email address was detected in the offer document.",
        })
    elif domain in FREE_EMAIL_DOMAINS:
        score -= 28
        indicators.append({
            "code": "FREE_EMAIL_DOMAIN",
            "severity": "High",
            "title": "Personal/Free Email Domain Used",
            "explanation": f"HR email uses '{domain}', which is a free webmail provider rather than an official corporate domain.",
        })
    elif any(domain.endswith(tld) for tld in SUSPICIOUS_TLDS):
        score -= 24
        indicators.append({
            "code": "SUSPICIOUS_TLD",
            "severity": "High",
            "title": "High-Risk Domain Extension",
            "explanation": f"Domain '{domain}' uses a TLD frequently associated with disposable recruitment scam sites.",
        })
    elif company_domain_verified:
        score += 4
        indicators.append({
            "code": "VERIFIED_CORP_DOMAIN",
            "severity": "Positive",
            "title": "Verified Corporate Domain",
            "explanation": f"Sender domain '{domain}' matches a verified company record.",
        })
    else:
        score -= 8
        indicators.append({
            "code": "UNVERIFIED_DOMAIN",
            "severity": "Medium",
            "title": "Company Domain Pending Verification",
            "explanation": f"Domain '{domain}' is not yet verified by an official HR administrator (Simulated DNS check).",
        })

    # 3. NLP Scam Keyword Scan
    matched_scams = [kw for kw in SCAM_KEYWORDS if kw in text_lower]
    if matched_scams:
        penalty = min(45, 18 * len(matched_scams))
        score -= penalty
        indicators.append({
            "code": "SCAM_PHRASE_DETECTED",
            "severity": "Critical",
            "title": "Advance-Fee / Scam Language Detected",
            "explanation": f"Detected suspicious phrases: {', '.join(matched_scams)}. Legitimate employers never charge candidates fees.",
        })

    # 4. Scikit-learn / Statistical Salary Anomaly Check
    normalized_inr = salary_annual * 84.0 if currency == "USD" else salary_annual
    if normalized_inr > 0:
        pred = _SALARY_MODEL.predict([[normalized_inr]])[0] if _SALARY_MODEL is not None else (-1 if normalized_inr > 4500000 else 1)
        if pred == -1 and normalized_inr > 4500000:
            score -= 15
            indicators.append({
                "code": "SALARY_ANOMALY_HIGH",
                "severity": "Medium",
                "title": "Unusually High Compensation Anomaly",
                "explanation": f"Offered compensation ({currency} {salary_annual:,.0f}) is a statistical outlier compared to standard market bands.",
            })
        elif normalized_inr < 180000:
            score -= 12
            indicators.append({
                "code": "SALARY_ANOMALY_LOW",
                "severity": "Medium",
                "title": "Below-Benchmark Compensation",
                "explanation": "Offered compensation is unusually low for a full-time professional role.",
            })
        else:
            indicators.append({
                "code": "SALARY_WITHIN_BAND",
                "severity": "Positive",
                "title": "Market-Aligned Compensation",
                "explanation": "Salary falls within expected industry distribution (Scikit-learn IsolationForest check).",
            })

    # 5. PDF Metadata & Digital Signature
    producer = (metadata.get("pdf_producer") or "").lower()
    if any(tool in producer for tool in ["canva", "ilovepdf", "photoshop", "gimp"]):
        score -= 14
        indicators.append({
            "code": "EDITED_PDF_METADATA",
            "severity": "Medium",
            "title": "Consumer PDF Editor Metadata",
            "explanation": f"PDF metadata indicates creation/editing via '{metadata.get('pdf_producer')}' instead of an enterprise HRIS.",
        })
    if metadata.get("has_digital_signature"):
        score += 4
        indicators.append({
            "code": "DIGITAL_SIGNATURE_PRESENT",
            "severity": "Positive",
            "title": "PDF Signature Field Detected",
            "explanation": "Document contains an embedded signature structure (cryptographic CA chain validation simulated).",
        })

    # 6. Duplicate SHA-256 Detection
    if is_duplicate:
        score -= 20
        indicators.append({
            "code": "DUPLICATE_DOCUMENT_HASH",
            "severity": "High",
            "title": "Duplicate File Fingerprint (SHA-256)",
            "explanation": "An identical document hash already exists in OFFERTRUST. Verify this is not a recycled template scam.",
        })

    final_score = max(5, min(99, score))
    if final_score >= 80:
        risk_level = "Low"
    elif final_score >= 60:
        risk_level = "Medium"
    elif final_score >= 35:
        risk_level = "High"
    else:
        risk_level = "Critical"

    return {
        "integrity_score": final_score,
        "risk_level": risk_level,
        "indicators": indicators,
        "advisory": "AI risk analysis is decision-support only and does not replace official HR confirmation.",
    }


def decode_offer_clauses(raw_text: str, salary_annual: float, currency: str) -> Dict[str, Any]:
    """AI Offer Decoder: detects employment bonds, non-compete, notice period, probation, and computes Fairness Score."""
    text = (raw_text or "").lower()
    has_bond = any(w in text for w in ["bond", "service agreement", "liquidated damages", "training cost"])
    has_non_compete = any(w in text for w in ["non-compete", "non compete", "restraint of trade", "competing business"])
    notice_match = re.search(r"(\d+)\s*(?:days?|months?)\s*notice", text)
    notice_period = notice_match.group(0) if notice_match else "60 days (standard)"

    fairness = 88
    if has_bond:
        fairness -= 18
    if has_non_compete:
        fairness -= 12

    clauses = [
        {
            "clause": "Employment Bond / Lock-in",
            "detected": has_bond,
            "risk": "High" if has_bond else "Clear",
            "summary": "Training/service bond clause detected. Review exit penalty terms carefully."
            if has_bond
            else "No restrictive financial bond detected.",
        },
        {
            "clause": "Non-Compete Restriction",
            "detected": has_non_compete,
            "risk": "Medium" if has_non_compete else "Clear",
            "summary": "Post-employment non-compete wording found; check enforceability in your jurisdiction."
            if has_non_compete
            else "No restrictive non-compete clause detected.",
        },
        {
            "clause": "Notice Period",
            "detected": True,
            "risk": "Low",
            "summary": f"Estimated notice period: {notice_period}.",
        },
    ]

    return {
        "fairness_score": max(30, fairness),
        "has_bond": has_bond,
        "has_non_compete": has_non_compete,
        "notice_period": notice_period,
        "clauses": clauses,
        "take_home_estimate": calculate_take_home(salary_annual, currency),
    }


def calculate_take_home(annual_ctc: float, currency: str = "INR", bonus_percent: float = 10.0, pf_enabled: bool = True) -> Dict[str, Any]:
    variable_pay = annual_ctc * (bonus_percent / 100.0)
    fixed_ctc = annual_ctc - variable_pay
    pf_annual = min(fixed_ctc * 0.06, 43200.0) if (pf_enabled and currency == "INR") else (fixed_ctc * 0.04 if pf_enabled else 0.0)
    # Simplified progressive tax estimate for demo clarity
    taxable = max(0.0, fixed_ctc - pf_annual)
    if currency == "INR":
        tax_annual = max(0.0, (taxable - 700000) * 0.15) if taxable > 700000 else 0.0
    else:
        tax_annual = taxable * 0.22
    net_annual = max(0.0, fixed_ctc - pf_annual - tax_annual)
    return {
        "annual_ctc": round(annual_ctc, 2),
        "fixed_annual": round(fixed_ctc, 2),
        "variable_bonus": round(variable_pay, 2),
        "pf_deduction_annual": round(pf_annual, 2),
        "estimated_tax_annual": round(tax_annual, 2),
        "net_annual_in_hand": round(net_annual, 2),
        "net_monthly_in_hand": round(net_annual / 12.0, 2),
        "currency": currency,
    }


def check_suspicious_domain_or_email(target: str) -> Dict[str, Any]:
    val = target.strip().lower()
    domain = val.split("@")[-1] if "@" in val else val.replace("https://", "").replace("http://", "").split("/")[0]
    flags = []
    risk = "Low"
    if domain in FREE_EMAIL_DOMAINS:
        flags.append("Free webmail provider — not an enterprise recruitment domain.")
        risk = "High"
    if any(domain.endswith(tld) for tld in SUSPICIOUS_TLDS):
        flags.append("Disposable or high-risk TLD detected.")
        risk = "Critical"
    if any(token in domain for token in ["jobs-", "-career", "hr-verify", "pay-"]):
        flags.append("Lookalike recruitment subdomain pattern detected.")
        risk = "High" if risk == "Low" else risk
    if not flags:
        flags.append("No immediate lookalike or free-domain red flags found (Simulated DNS/WHOIS check).")
    return {
        "target": target,
        "extracted_domain": domain,
        "risk_level": risk,
        "flags": flags,
        "integration_mode": "Simulated DNS & Scam Pattern Intelligence",
    }


def _get_gemini_api_key() -> str:
    return (settings.GEMINI_API_KEY or os.getenv("GEMINI_API_KEY") or "").strip()


def _safe_gemini_error(exc: Exception, api_key: str) -> str:
    raw = str(exc)
    if api_key:
        raw = raw.replace(api_key, "[REDACTED]")
    lowered = raw.lower()
    if any(tok in lowered for tok in ["api_key_invalid", "invalid api key", "permission_denied", "401", "403", "unauthenticated"]):
        return "Gemini API key is invalid or unauthorized. Falling back to local AI engine."
    if any(tok in lowered for tok in ["deadline_exceeded", "timed out", "timeout", "504"]):
        return "Gemini API request timed out. Falling back to local AI engine."
    if any(tok in lowered for tok in ["429", "resource_exhausted", "503", "unavailable"]):
        return "Gemini API is temporarily busy or quota-limited. Falling back to local AI engine."
    return "Gemini API request failed safely. Falling back to local AI engine."


def _call_gemini(prompt: str) -> Dict[str, Any]:
    api_key = _get_gemini_api_key()
    if not api_key:
        return {"ok": False, "error": "GEMINI_API_KEY is not configured.", "text": None, "model": None}
    if genai is None or genai_types is None:
        return {"ok": False, "error": "google-genai SDK is not installed.", "text": None, "model": None}

    seen_models = []
    for m in SUPPORTED_GEMINI_MODELS:
        if m and m not in seen_models:
            seen_models.append(m)

    last_error = "Gemini API unavailable."
    for model_name in seen_models:
        try:
            client = genai.Client(
                api_key=api_key,
                http_options=genai_types.HttpOptions(timeout=settings.GEMINI_TIMEOUT_MS),
            )
            response = client.models.generate_content(model=model_name, contents=prompt)
            text = (getattr(response, "text", None) or "").strip()
            if text:
                return {"ok": True, "text": text, "model": model_name, "error": None}
        except Exception as exc:
            last_error = _safe_gemini_error(exc, api_key)
            logger.warning("Gemini model %s call failed: %s", model_name, last_error)
            # Do not retry other models if key itself is invalid
            if "invalid or unauthorized" in last_error.lower():
                break

    return {"ok": False, "text": None, "model": None, "error": last_error}


def test_gemini_connection() -> Dict[str, Any]:
    api_key = _get_gemini_api_key()
    if not api_key:
        return {
            "connected": False,
            "model": None,
            "message": "GEMINI_API_KEY is missing in environment.",
        }
    res = _call_gemini("Reply with exactly: OFFERTRUST_GEMINI_OK")
    if res["ok"]:
        return {
            "connected": True,
            "model": res["model"],
            "message": "Gemini API connection verified successfully.",
        }
    return {
        "connected": False,
        "model": None,
        "message": res["error"] or "Gemini API connection failed.",
    }


def fraud_chatbot_reply(message: str, offer_context: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    context_str = ""
    if offer_context:
        context_str = (
            f"\nOffer Context: ID={offer_context.get('offer_uid')}, "
            f"Company={offer_context.get('company_name')}, "
            f"IntegrityScore={offer_context.get('integrity_score')}/100, "
            f"RiskLevel={offer_context.get('risk_level')}, "
            f"Status={offer_context.get('status')}."
        )

    gemini_prompt = (
        "You are the OFFERTRUST Fraud Shield Assistant helping job candidates detect fake offers, "
        "advance-fee scams, suspicious HR domains, and unfair employment bonds. "
        "Keep answers concise (2-4 sentences), practical, and never claim AI replaces official HR confirmation."
        f"{context_str}\nUser Question: {message}"
    )
    gemini_res = _call_gemini(gemini_prompt)
    if gemini_res["ok"]:
        return {
            "reply": gemini_res["text"],
            "mode": f"Google Gemini ({gemini_res['model']})",
            "ai_provider": "gemini",
        }

    q = message.lower()
    if any(w in q for w in ["fee", "deposit", "money", "pay", "upi", "bank"]):
        reply = (
            "CRITICAL WARNING: Legitimate employers NEVER ask candidates for registration fees, laptop deposits, "
            "or training payments. If an offer asks for money, do not pay and submit a Fraud Report immediately."
        )
    elif any(w in q for w in ["bond", "non-compete", "notice"]):
        reply = (
            "Employment bonds and non-compete clauses should be reviewed carefully. Use the AI Offer Decoder page "
            "to inspect bond duration, exit penalties, and notice period fairness."
        )
    elif any(w in q for w in ["qr", "verify", "confirm", "hr"]):
        reply = (
            "Every OFFERTRUST offer receives a unique Offer ID and dynamic QR code. Even if AI Integrity Score is high, "
            "official HR confirmation from a verified company domain is required for 'Verified' status."
        )
    elif offer_context:
        reply = (
            f"Offer {offer_context.get('offer_uid')} from {offer_context.get('company_name')} currently has an "
            f"Integrity Score of {offer_context.get('integrity_score')}/100 ({offer_context.get('risk_level')} risk) "
            f"and status '{offer_context.get('status')}'."
        )
    else:
        reply = (
            "I am the OFFERTRUST Fraud Shield Assistant. Ask me about suspicious HR emails, upfront fee scams, "
            "employment bonds, take-home salary estimates, or how QR verification works."
        )
    return {
        "reply": reply,
        "mode": "OFFERTRUST Rule + NLP Fallback",
        "ai_provider": "local-fallback",
        "fallback_reason": gemini_res.get("error"),
    }



def analyze_offer_with_ai(
    raw_text: str,
    company_name: str,
    salary_annual: float,
    currency: str = "INR",
    hr_email: Optional[str] = None,
    pdf_metadata: Optional[Dict[str, Any]] = None,
    company_domain_verified: bool = False,
    company_blacklisted: bool = False,
    is_duplicate: bool = False,
) -> Dict[str, Any]:
    risk_res = analyze_offer_risk(
        company_name=company_name,
        hr_email=hr_email,
        salary_annual=salary_annual,
        currency=currency,
        raw_text=raw_text,
        metadata=pdf_metadata or {},
        company_domain_verified=company_domain_verified,
        company_blacklisted=company_blacklisted,
        is_duplicate=is_duplicate,
    )
    decoder = decode_offer_clauses(raw_text=raw_text, salary_annual=salary_annual, currency=currency)
    explanations = [
        {
            "category": ind.get("title", ind.get("code", "Signal")),
            "severity": "Low" if ind.get("severity") == "Positive" else ind.get("severity", "Medium"),
            "message": ind.get("explanation", ""),
        }
        for ind in risk_res.get("indicators", [])
    ]
    summary_text = decoder.get("summary", "Offer analyzed.")
    if raw_text and len(raw_text.strip()) > 20:
        gemini_summary = _call_gemini(
            f"Summarize any key risks, bond/non-compete clauses, or positive trust signals in 2 sentences "
            f"for this job offer from '{company_name}' (Score {risk_res['integrity_score']}/100, {risk_res['risk_level']} risk):\n"
            f"{raw_text[:1500]}"
        )
        if gemini_summary["ok"] and gemini_summary["text"]:
            summary_text = f"{gemini_summary['text']} (Verified via {gemini_summary['model']})"

    return {
        "integrity_score": risk_res["integrity_score"],
        "risk_level": risk_res["risk_level"],
        "risk_explanations": explanations,
        "ai_decoder": {
            "employment_bond_detected": decoder.get("employment_bond_detected", False),
            "non_compete_detected": decoder.get("non_compete_detected", False),
            "notice_period": decoder.get("notice_period", "Unspecified"),
            "offer_fairness_score": decoder.get("offer_fairness_score", 75),
            "summary": summary_text,
            "advisory_notice": risk_res.get("advisory_notice", ""),
        },
    }


def analyze_website_or_email(url_or_email: str) -> Dict[str, Any]:
    res = check_suspicious_domain_or_email(url_or_email)
    risk_score_map = {"Low": 15, "Medium": 45, "High": 75, "Critical": 95}
    return {
        "target": res["target"],
        "extracted_domain": res["extracted_domain"],
        "risk_level": res["risk_level"],
        "risk_score": risk_score_map.get(res["risk_level"], 30),
        "findings": res["flags"],
        "integration_mode": res["integration_mode"],
    }
