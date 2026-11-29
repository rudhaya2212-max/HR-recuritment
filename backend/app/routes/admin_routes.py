from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.middleware.auth import get_current_user, require_roles
from app.models.models import AuditLog, Company, FraudReport, Notification, Offer, User
from app.schemas.schemas import FraudReportCreate, FraudReportReview

router = APIRouter(tags=["Admin, Companies, Fraud & Audit"])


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
    comp = db.query(Company).filter(Company.id == company_id).first()
    if not comp:
        raise HTTPException(status_code=404, detail="Company not found")
    comp.domain_verified = True
    comp.trust_score = min(100.0, comp.trust_score + 10.0)
    db.add(AuditLog(
        user_id=current_user.id,
        user_email=current_user.email,
        event_type="COMPANY_DOMAIN_VERIFIED",
        details=f"Verified domain {comp.domain} (Simulated DNS TXT check)",
    ))
    db.commit()
    return {"message": f"Domain '{comp.domain}' marked verified (simulated DNS TXT check).", "trust_score": comp.trust_score}


@router.get("/fraud-reports")
def list_fraud_reports(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    q = db.query(FraudReport)
    if current_user.role == "candidate":
        q = q.filter(FraudReport.reporter_id == current_user.id)
    reports = q.order_by(FraudReport.created_at.desc()).all()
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
    db.add(AuditLog(
        user_id=current_user.id,
        user_email=current_user.email,
        event_type="FRAUD_REPORT_SUBMITTED",
        details=f"Reported '{payload.company_name}' (pending human review — never auto-blacklisted).",
        is_alert=True,
    ))
    db.commit()
    db.refresh(report)
    return {"id": report.id, "status": report.status, "message": "Fraud report submitted for Super Admin human review."}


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

    if payload.blacklist_company and payload.status == "Confirmed Fraud":
        comp = db.query(Company).filter(Company.name.ilike(f"%{report.company_name}%")).first()
        if comp:
            comp.is_blacklisted = True
            comp.blacklist_reason = payload.blacklist_reason or report.description
            comp.trust_score = 5.0

    db.add(AuditLog(
        user_id=current_user.id,
        user_email=current_user.email,
        event_type="FRAUD_REPORT_REVIEWED",
        details=f"Report #{report.id} set to '{payload.status}' (Blacklist={payload.blacklist_company})",
        is_alert=True,
    ))
    db.commit()
    return {"id": report.id, "status": report.status}


@router.get("/admin/stats")
def get_admin_stats(
    current_user: User = Depends(require_roles(["admin"])),
    db: Session = Depends(get_db),
):
    """Returns aggregated platform counts using SQL COUNT queries."""
    total_users = db.query(func.count(User.id)).scalar() or 0
    candidates_count = db.query(func.count(User.id)).filter(User.role == "candidate").scalar() or 0
    hr_count = db.query(func.count(User.id)).filter(User.role.in_(["hr", "company"])).scalar() or 0
    companies_count = db.query(func.count(Company.id)).scalar() or 0
    total_offers = db.query(func.count(Offer.id)).scalar() or 0
    verified_offers = db.query(func.count(Offer.id)).filter(Offer.status == "Verified").scalar() or 0
    pending_offers = db.query(func.count(Offer.id)).filter(Offer.status == "Pending Verification").scalar() or 0
    rejected_offers = db.query(func.count(Offer.id)).filter(Offer.status == "Rejected").scalar() or 0
    high_risk_offers = db.query(func.count(Offer.id)).filter(Offer.risk_level.in_(["High", "Critical"])).scalar() or 0
    fraud_reports_count = db.query(func.count(FraudReport.id)).scalar() or 0
    blacklisted_companies = db.query(func.count(Company.id)).filter(Company.is_blacklisted == True).scalar() or 0

    return {
        "total_users": total_users,
        "candidates_count": candidates_count,
        "hr_count": hr_count,
        "companies_count": companies_count,
        "total_offers": total_offers,
        "verified_offers": verified_offers,
        "pending_offers": pending_offers,
        "rejected_offers": rejected_offers,
        "high_risk_offers": high_risk_offers,
        "fraud_reports_count": fraud_reports_count,
        "blacklisted_companies": blacklisted_companies,
    }


@router.get("/admin/users")
def list_all_users(
    current_user: User = Depends(require_roles(["admin"])),
    db: Session = Depends(get_db),
):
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


@router.patch("/admin/users/{user_id}/toggle-approve")
def toggle_user_approval(
    user_id: int,
    current_user: User = Depends(require_roles(["admin"])),
    db: Session = Depends(get_db),
):
    u = db.query(User).filter(User.id == user_id).first()
    if not u:
        raise HTTPException(status_code=404, detail="User not found")
    u.is_approved = not u.is_approved
    db.commit()
    return {"id": u.id, "is_approved": u.is_approved}


@router.get("/audit-logs")
def get_audit_logs(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(AuditLog)
    if current_user.role != "admin":
        q = q.filter(AuditLog.user_id == current_user.id)
    logs = q.order_by(AuditLog.created_at.desc()).limit(100).all()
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
def get_notifications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    notifs = (
        db.query(Notification)
        .filter(Notification.user_id == current_user.id)
        .order_by(Notification.created_at.desc())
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
        for n in notifs
    ]


@router.patch("/notifications/{notif_id}/read")
def mark_notification_read(
    notif_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    n = db.query(Notification).filter(Notification.id == notif_id, Notification.user_id == current_user.id).first()
    if not n:
        raise HTTPException(status_code=404, detail="Notification not found")
    n.is_read = True
    db.commit()
    return {"id": n.id, "is_read": True}
