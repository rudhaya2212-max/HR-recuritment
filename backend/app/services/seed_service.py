import json
from sqlalchemy.orm import Session
from app.models.models import (
    AuditLog,
    CampusDrive,
    Company,
    FraudReport,
    Notification,
    Offer,
    OfferRevision,
    User,
)
from app.utils.security import compute_sha256, generate_secure_token, hash_password


def seed_initial_data(db: Session) -> None:
    if db.query(User).count() > 0:
        return

    # 1. Companies
    technova = Company(
        name="TechNova Solutions Pvt Ltd",
        domain="technova.io",
        domain_verified=True,
        trust_score=94.5,
        industry="Cloud & AI Software",
        headquarters="Bengaluru, India",
    )
    finedge = Company(
        name="FinEdge Global Services",
        domain="finedge.com",
        domain_verified=True,
        trust_score=89.0,
        industry="FinTech",
        headquarters="Mumbai, India",
    )
    apex = Company(
        name="Apex Cybernetics Corp",
        domain="apex-cyber-jobs.xyz",
        domain_verified=False,
        trust_score=28.0,
        industry="Unverified",
        headquarters="Unknown",
    )
    db.add_all([technova, finedge, apex])
    db.flush()

    # 2. Users
    demo_hash = hash_password("OfferTrust@2026")
    privacy_hash = hash_password("VaultPin@2026")

    candidate = User(
        email="aarav.sharma@student.edu",
        full_name="Aarav Sharma",
        password_hash=demo_hash,
        privacy_password_hash=privacy_hash,
        role="candidate",
        phone="+91-9876543210",
        mfa_enabled=True,
    )
    hr_user = User(
        email="priya.nair@technova.io",
        full_name="Priya Nair (Lead HR)",
        password_hash=demo_hash,
        role="hr",
        company_id=technova.id,
    )
    company_user = User(
        email="admin@technova.io",
        full_name="TechNova Corporate Admin",
        password_hash=demo_hash,
        role="company",
        company_id=technova.id,
    )
    super_admin = User(
        email="superadmin@offertrust.io",
        full_name="Vikram Rao (Super Admin)",
        password_hash=demo_hash,
        role="admin",
    )
    placement_officer = User(
        email="tpo@nit.edu",
        full_name="Dr. Meera Iyer (TPO)",
        password_hash=demo_hash,
        role="placement_officer",
    )
    db.add_all([candidate, hr_user, company_user, super_admin, placement_officer])
    db.flush()

    # 3. Offers
    offer1 = Offer(
        offer_uid="OT-2026-8841",
        candidate_id=candidate.id,
        company_id=technova.id,
        hr_id=hr_user.id,
        company_name="TechNova Solutions Pvt Ltd",
        candidate_name="Aarav Sharma",
        designation="Software Development Engineer II",
        salary_annual=1850000.0,
        currency="INR",
        joining_date="2026-07-01",
        expiry_date="2026-12-20",
        hr_email="priya.nair@technova.io",
        hr_name="Priya Nair",
        file_name="TechNova_SDE2_Offer_Aarav.pdf",
        file_hash_sha256=compute_sha256(b"TechNova_SDE2_Offer_Aarav_v1"),
        ocr_raw_text="TechNova Solutions Pvt Ltd Offer Letter for Aarav Sharma, SDE II, CTC INR 18,50,000.",
        ocr_engine_mode="pypdf (PDF Text Layer)",
        integrity_score=95,
        risk_level="Low",
        risk_explanations_json=json.dumps([
            {"severity": "Low", "category": "Email Domain", "message": "HR email domain 'technova.io' matches verified corporate domain."},
            {"severity": "Low", "category": "Salary Benchmark", "message": "Offered compensation aligns with market distribution."},
        ]),
        ai_decoder_json=json.dumps({
            "employment_bond_detected": False,
            "non_compete_detected": False,
            "notice_period": "60 days notice",
            "offer_fairness_score": 91,
            "summary": "Offer appears balanced with standard corporate terms.",
            "advisory_notice": "AI analysis is decision-support only and does NOT replace official HR confirmation.",
        }),
        status="Verified",
        in_vault=True,
        qr_token=generate_secure_token(12),
        revision_number=1,
    )

    offer2 = Offer(
        offer_uid="OT-2026-9012",
        candidate_id=candidate.id,
        company_id=finedge.id,
        company_name="FinEdge Global Services",
        candidate_name="Aarav Sharma",
        designation="Backend Engineer - Payments",
        salary_annual=1600000.0,
        currency="INR",
        joining_date="2026-08-01",
        expiry_date="2026-12-10",
        hr_email="talent@finedge.com",
        hr_name="Rohan Kapoor",
        file_name="FinEdge_Backend_Offer.pdf",
        file_hash_sha256=compute_sha256(b"FinEdge_Backend_Offer_v1"),
        ocr_raw_text="FinEdge Global Services Offer for Aarav Sharma, Backend Engineer, INR 16,00,000, 12-month service bond.",
        ocr_engine_mode="pypdf (PDF Text Layer)",
        integrity_score=84,
        risk_level="Low",
        risk_explanations_json=json.dumps([
            {"severity": "Low", "category": "Email Domain", "message": "HR email domain 'finedge.com' matches verified corporate domain."},
            {"severity": "Medium", "category": "Clause Alert", "message": "12-month service bond clause detected in offer text."},
        ]),
        ai_decoder_json=json.dumps({
            "employment_bond_detected": True,
            "non_compete_detected": False,
            "notice_period": "30 days notice",
            "offer_fairness_score": 74,
            "summary": "Review restrictive bond clause before signing.",
            "advisory_notice": "AI analysis is decision-support only and does NOT replace official HR confirmation.",
        }),
        status="Pending Verification",
        in_vault=True,
        qr_token=generate_secure_token(12),
        revision_number=1,
    )

    offer3 = Offer(
        offer_uid="OT-2026-7730",
        candidate_id=candidate.id,
        company_id=apex.id,
        company_name="Apex Cybernetics Corp",
        candidate_name="Aarav Sharma",
        designation="Remote Cloud Architect",
        salary_annual=5200000.0,
        currency="INR",
        joining_date="2026-12-05",
        expiry_date="2026-12-01",
        hr_email="hr.apexcyber@gmail.com",
        hr_name="Unknown Recruiter",
        file_name="Apex_Urgent_Offer.pdf",
        file_hash_sha256=compute_sha256(b"Apex_Urgent_Offer_scam"),
        ocr_raw_text="Congratulations! Pay refundable laptop deposit and registration fee of INR 15,000 via urgent wire before joining.",
        ocr_engine_mode="Simulated OCR Fallback",
        integrity_score=18,
        risk_level="Critical",
        risk_explanations_json=json.dumps([
            {"severity": "High", "category": "Email Domain", "message": "HR email 'hr.apexcyber@gmail.com' uses free webmail (gmail.com)."},
            {"severity": "Critical", "category": "Scam Phrase", "message": "Requests upfront registration/laptop deposit before onboarding."},
            {"severity": "High", "category": "Salary Anomaly", "message": "Offered compensation is a statistical outlier above market benchmarks."},
        ]),
        ai_decoder_json=json.dumps({
            "employment_bond_detected": False,
            "non_compete_detected": True,
            "notice_period": "Unspecified",
            "offer_fairness_score": 15,
            "summary": "Critical fraud indicators detected. Do NOT pay any upfront deposit.",
            "advisory_notice": "AI analysis is decision-support only and does NOT replace official HR confirmation.",
        }),
        status="Rejected",
        in_vault=False,
        qr_token=generate_secure_token(12),
        revision_number=1,
    )

    db.add_all([offer1, offer2, offer3])
    db.flush()

    db.add_all([
        OfferRevision(offer_id=offer1.id, revision_number=1, action="HR Confirmed & Verified", actor_email="priya.nair@technova.io", notes="Digitally verified against TechNova ATS."),
        OfferRevision(offer_id=offer2.id, revision_number=1, action="AI Analyzed - Queued for HR", actor_email="aarav.sharma@student.edu", notes="Uploaded by candidate."),
        OfferRevision(offer_id=offer3.id, revision_number=1, action="Flagged Critical Risk", actor_email="system@offertrust.io", notes="Upfront fee scam indicators detected."),
    ])

    # 4. Fraud Reports
    db.add_all([
        FraudReport(
            offer_uid="OT-2026-7730",
            reporter_id=candidate.id,
            company_name="Apex Cybernetics Corp",
            suspicious_email="hr.apexcyber@gmail.com",
            suspicious_website="http://apex-cyber-jobs.xyz",
            description="Demanded INR 15,000 refundable laptop deposit via UPI/wire transfer.",
            evidence_notes="Email headers and PDF offer attached.",
            severity="Critical",
            status="Under Review",
        ),
        FraudReport(
            company_name="GlobalTech Fake Hiring",
            suspicious_email="recruitment.globaltech@yahoo.com",
            suspicious_website="https://globaltech-offer-claim.top",
            description="Impersonating GlobalTech HR on WhatsApp and charging training fees.",
            severity="High",
            status="Confirmed Fraud",
        ),
    ])

    # 5. Campus Drives
    db.add_all([
        CampusDrive(
            university_name="National Institute of Technology",
            drive_title="Fall 2026 SDE Campus Drive",
            company_name="TechNova Solutions Pvt Ltd",
            one_student_one_offer=True,
            total_offers=42,
            verified_offers=39,
            status="Active",
        ),
        CampusDrive(
            university_name="IIT Bombay Placement Cell",
            drive_title="FinTech Quant Analyst Drive",
            company_name="FinEdge Global Services",
            one_student_one_offer=True,
            total_offers=18,
            verified_offers=17,
            status="Active",
        ),
    ])

    # 6. Audit Logs & Notifications
    db.add_all([
        AuditLog(user_id=candidate.id, user_email=candidate.email, event_type="LOGIN_SUCCESS", ip_address="192.168.1.24", details="Authenticated via Argon2 + JWT", is_alert=False),
        AuditLog(user_id=candidate.id, user_email=candidate.email, event_type="VAULT_ENCRYPT", ip_address="192.168.1.24", details="Offer OT-2026-8841 encrypted with AES-256-GCM", is_alert=False),
        AuditLog(user_id=candidate.id, user_email=candidate.email, event_type="SUSPICIOUS_OFFER_ALERT", ip_address="192.168.1.24", details="Critical risk score (18/100) on OT-2026-7730", is_alert=True),
    ])

    db.add_all([
        Notification(user_id=candidate.id, title="Offer Verified by HR", message="TechNova Solutions confirmed offer OT-2026-8841.", category="verification"),
        Notification(user_id=candidate.id, title="Critical Fraud Alert", message="Offer OT-2026-7730 triggered upfront fee scam detection.", category="security"),
        Notification(user_id=candidate.id, title="Offer Expiry Reminder", message="FinEdge offer OT-2026-9012 expires on 2026-12-10.", category="expiry"),
    ])

    db.commit()
