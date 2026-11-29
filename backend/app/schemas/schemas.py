from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, EmailStr


class RegisterRequest(BaseModel):
    email: EmailStr
    full_name: str
    password: str
    role: str = "candidate"
    company_name: Optional[str] = None
    company_domain: Optional[str] = None
    phone: Optional[str] = None


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class OTPVerifyRequest(BaseModel):
    email: EmailStr
    otp_code: str


class PrivacyPasswordRequest(BaseModel):
    privacy_password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: Dict[str, Any]


class OfferStatusUpdate(BaseModel):
    status: str  # HR Confirmed, Verified, Rejected, Withdrawn, Accepted
    notes: Optional[str] = None


class OfferCreateManual(BaseModel):
    company_name: str
    candidate_name: str
    designation: str
    salary_annual: float
    currency: str = "INR"
    joining_date: Optional[str] = None
    expiry_date: Optional[str] = None
    hr_email: Optional[str] = None
    hr_name: Optional[str] = None
    offer_text: Optional[str] = None


class FraudReportCreate(BaseModel):
    offer_uid: Optional[str] = None
    company_name: str
    suspicious_email: Optional[str] = None
    suspicious_website: Optional[str] = None
    description: str
    evidence_notes: Optional[str] = None
    severity: str = "High"


class FraudReportReview(BaseModel):
    status: str
    blacklist_company: bool = False
    blacklist_reason: Optional[str] = None


class VaultShareCreate(BaseModel):
    offer_id: int
    access_password: str
    expires_hours: int = 24


class VaultShareAccess(BaseModel):
    access_password: str


class ChatbotQuery(BaseModel):
    message: str
    offer_uid: Optional[str] = None


class CampusDriveCreate(BaseModel):
    university_name: str
    drive_title: str
    company_name: str
    one_student_one_offer: bool = True


class SalaryCalcRequest(BaseModel):
    annual_ctc: float
    currency: str = "INR"
    bonus_percent: float = 10.0
    pf_enabled: bool = True
    designation: str = "Software Engineer"


class WebsiteCheckRequest(BaseModel):
    url_or_email: str
