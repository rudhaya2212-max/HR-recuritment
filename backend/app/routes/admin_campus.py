from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.middleware.auth import get_current_user, require_roles
from app.models.models import AuditLog, CampusDrive, Company, FraudReport, Offer, User
from app.schemas.schemas import CampusDriveCreate, FraudReportCreate, FraudReportReview

router = APIRouter(prefix="/governance", tags=["Companies, Fraud Reports, Campus & Admin"])


@router.get("/companies")
def list_companies(db: Session = Depends(get_db)):
    companies = db.query(Company).order_by(Company.trust_score.desc()).all()
    return [
        {
            "id": c.id,
            "name": c.name,
            "domain": c.domain,
            "domain_verified": c.domain_verified,
            "trust_score": c.trust_score,
            "industry": c.industry,
            "headquarters": c.headquarters,
            "is_blacklisted": c.is_blacklisted,
            "blacklist_reason": c.blacklist_reason,
        }
        for c in companies
    ]


@router.post("/companies/{company_id}/verify-domain")
def verify_company_domain(
    company_id: int,
    current_user: User = Depends(require_roles(["hr", "company", "admin"])),
    db: Session = Depends(get_db),
):
    c = db.query(Company).filter(Company.id == company_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Company not found")
    c.domain_verified = True
    c.trust_score = min(99.0, c.trust_score + 10.0)
    db.add(
        AuditLog(
            user_id=current_user.id,
            user_email=current_user.email,
            event_type="COMPANY_DOMAIN_VERIFIED",
            details=f"Verified domain '{c.domain}' for {c.name} (Simulated DNS TXT verification)",
        )
    )
    db.commit()
    return {"id": c.id, "domain": c.domain, "domain_verified": True, "trust_score": c.trust_score}


@router.post("/fraud-reports")
def submit_fraud_report(
    payload: FraudReportCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    report = FraudReport(
        offer_uid=payload.offer_uid,
        reporter_id=current_user.id,
        company_name=payload.company_name,
        suspicious_email=payload.suspicious_email,
        suspicious_website=payload.suspicious_website,
        description=payload.description,
        evidence_notes=payload.evidence_notes,
        severity=payload.severity,
        status="Under Review",
    )
    db.add(report)
    db.add(
        AuditLog(
            user_id=current_user.id,
            user_email=current_user.email,
            event_type="FRAUD_REPORT_SUBMITTED",
            details=f"Reported {payload.company_name} ({payload.severity}). Pending human admin review before any blacklist action.",
            is_alert=True,
        )
    )
    db.commit()
    db.refresh(report)
    return {"id": report.id, "status": report.status, "message": "Fraud report submitted for human review."}


@router.get("/fraud-reports")
def list_fraud_reports(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    reports = db.query(FraudReport).order_by(FraudReport.created_at.desc()).all()
    return [
        {
            "id": r.id,
            "offer_uid": r.offer_uid,
            "company_name": r.company_name,
            "suspicious_email": r.suspicious_email,
            "suspicious_website": r.suspicious_website,
            "description": r.description,
            "evidence_notes": r.evidence_notes,
            "severity": r.severity,
            "status": r.status,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in reports
    ]


@router.patch("/fraud-reports/{report_id}/review")
def review_fraud_report(
    report_id: int,
    payload: FraudReportReview,
    current_user: User = Depends(require_roles(["admin"])),
    db: Session = Depends(get_db),
):
    report = db.query(FraudReport).filter(FraudReport.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Fraud report not found")

    report.status = payload.status
    report.reviewed_by = current_user.id

    # Never blacklist based solely on unverified allegations: requires explicit admin review + Confirmed Fraud
    if payload.blacklist_company and payload.status == "Confirmed Fraud":
        comp = db.query(Company).filter(Company.name.ilike(f"%{report.company_name}%")).first()
        if comp:
            comp.is_blacklisted = True
            comp.blacklist_reason = payload.blacklist_reason or report.description
            comp.trust_score = 10.0

    db.add(
        AuditLog(
            user_id=current_user.id,
            user_email=current_user.email,
            event_type="FRAUD_REPORT_REVIEWED",
            details=f"Report #{report.id} set to '{payload.status}' (Blacklist={payload.blacklist_company})",
        )
    )
    db.commit()
    return {"id": report.id, "status": report.status}


@router.get("/campus-drives")
def list_campus_drives(db: Session = Depends(get_db)):
    drives = db.query(CampusDrive).order_by(CampusDrive.created_at.desc()).all()
    return [
        {
            "id": d.id,
            "university_name": d.university_name,
            "drive_title": d.drive_title,
            "company_name": d.company_name,
            "one_student_one_offer": d.one_student_one_offer,
            "total_offers": d.total_offers,
            "verified_offers": d.verified_offers,
            "status": d.status,
        }
        for d in drives
    ]


@router.post("/campus-drives")
def create_campus_drive(
    payload: CampusDriveCreate,
    current_user: User = Depends(require_roles(["placement_officer", "admin", "hr"])),
    db: Session = Depends(get_db),
):
    drive = CampusDrive(
        university_name=payload.university_name,
        drive_title=payload.drive_title,
        company_name=payload.company_name,
        one_student_one_offer=payload.one_student_one_offer,
    )
    db.add(drive)
    db.commit()
    db.refresh(drive)
    return drive


@router.patch("/campus-drives/{drive_id}/toggle-policy")
def toggle_one_offer_policy(
    drive_id: int,
    current_user: User = Depends(require_roles(["placement_officer", "admin"])),
    db: Session = Depends(get_db),
):
    drive = db.query(CampusDrive).filter(CampusDrive.id == drive_id).first()
    if not drive:
        raise HTTPException(status_code=404, detail="Campus drive not found")
    drive.one_student_one_offer = not drive.one_student_one_offer
    db.commit()
    return {"id": drive.id, "one_student_one_offer": drive.one_student_one_offer}


@router.get("/admin/overview")
def admin_overview(current_user: User = Depends(require_roles(["admin", "hr", "company"])), db: Session = Depends(get_db)):
    total_offers = db.query(Offer).count()
    verified_offers = db.query(Offer).filter(Offer.status == "Verified").count()
    pending_offers = db.query(Offer).filter(Offer.status == "Pending Verification").count()
    rejected_offers = db.query(Offer).filter(Offer.status == "Rejected").count()
    withdrawn_offers = db.query(Offer).filter(Offer.status == "Withdrawn").count()
    high_risk_offers = db.query(Offer).filter(Offer.risk_level.in_(["High", "Critical"])).count()
    return {
        "total_users": db.query(User).count(),
        "total_companies": db.query(Company).count(),
        "total_offers": total_offers,
        "verified_offers": verified_offers,
        "pending_offers": pending_offers,
        "rejected_offers": rejected_offers,
        "withdrawn_offers": withdrawn_offers,
        "high_risk_offers": high_risk_offers,
        "open_fraud_reports": db.query(FraudReport).filter(FraudReport.status == "Under Review").count(),
    }


@router.get("/admin/users")
def list_users(current_user: User = Depends(require_roles(["admin"])), db: Session = Depends(get_db)):
    users = db.query(User).order_by(User.created_at.desc()).all()
    return [
        {
            "id": u.id,
            "email": u.email,
            "full_name": u.full_name,
            "role": u.role,
            "is_active": u.is_active,
            "is_approved": u.is_approved,
            "mfa_enabled": u.mfa_enabled,
        }
        for u in users
    ]
