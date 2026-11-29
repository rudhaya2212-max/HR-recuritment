from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship
from app.database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    full_name = Column(String(255), nullable=False)
    password_hash = Column(Text, nullable=False)
    privacy_password_hash = Column(Text, nullable=True)
    role = Column(String(50), nullable=False, default="candidate")  # candidate, hr, company, admin, placement_officer
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=True)
    phone = Column(String(30), nullable=True)
    mfa_enabled = Column(Boolean, default=False)
    is_active = Column(Boolean, default=True)
    is_approved = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    company = relationship("Company", back_populates="users")


class Company(Base):
    __tablename__ = "companies"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    domain = Column(String(255), unique=True, index=True, nullable=False)
    domain_verified = Column(Boolean, default=False)
    trust_score = Column(Float, default=75.0)
    industry = Column(String(120), nullable=True)
    headquarters = Column(String(150), nullable=True)
    is_blacklisted = Column(Boolean, default=False)
    blacklist_reason = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    users = relationship("User", back_populates="company")
    offers = relationship("Offer", back_populates="company")


class Offer(Base):
    __tablename__ = "offers"

    id = Column(Integer, primary_key=True, index=True)
    offer_uid = Column(String(64), unique=True, index=True, nullable=False)
    candidate_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=True)
    hr_id = Column(Integer, ForeignKey("users.id"), nullable=True)

    company_name = Column(String(255), nullable=False)
    candidate_name = Column(String(255), nullable=False)
    designation = Column(String(255), nullable=False)
    salary_annual = Column(Float, nullable=False, default=0.0)
    currency = Column(String(16), default="INR")
    joining_date = Column(String(64), nullable=True)
    expiry_date = Column(String(64), nullable=True)
    hr_email = Column(String(255), nullable=True)
    hr_name = Column(String(255), nullable=True)

    file_name = Column(String(255), nullable=True)
    file_hash_sha256 = Column(String(128), index=True, nullable=True)
    encrypted_file_path = Column(Text, nullable=True)
    ocr_raw_text = Column(Text, nullable=True)
    ocr_engine_mode = Column(String(120), nullable=True)

    integrity_score = Column(Integer, default=0)
    risk_level = Column(String(32), default="Medium")  # Low, Medium, High, Critical
    risk_explanations_json = Column(Text, nullable=True)
    ai_decoder_json = Column(Text, nullable=True)

    status = Column(String(48), default="Pending Verification")
    is_duplicate = Column(Boolean, default=False)
    duplicate_of_uid = Column(String(64), nullable=True)
    in_vault = Column(Boolean, default=False)
    qr_token = Column(String(128), unique=True, index=True, nullable=True)
    revision_number = Column(Integer, default=1)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    company = relationship("Company", back_populates="offers")
    revisions = relationship("OfferRevision", back_populates="offer", cascade="all, delete-orphan")


class OfferRevision(Base):
    __tablename__ = "offer_revisions"

    id = Column(Integer, primary_key=True, index=True)
    offer_id = Column(Integer, ForeignKey("offers.id", ondelete="CASCADE"), nullable=False)
    revision_number = Column(Integer, nullable=False)
    action = Column(String(100), nullable=False)
    actor_email = Column(String(255), nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    offer = relationship("Offer", back_populates="revisions")


class FraudReport(Base):
    __tablename__ = "fraud_reports"

    id = Column(Integer, primary_key=True, index=True)
    offer_uid = Column(String(64), nullable=True)
    reporter_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    company_name = Column(String(255), nullable=False)
    suspicious_email = Column(String(255), nullable=True)
    suspicious_website = Column(String(255), nullable=True)
    description = Column(Text, nullable=False)
    evidence_notes = Column(Text, nullable=True)
    severity = Column(String(32), default="High")
    status = Column(String(48), default="Under Review")
    reviewed_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class CampusDrive(Base):
    __tablename__ = "campus_drives"

    id = Column(Integer, primary_key=True, index=True)
    university_name = Column(String(255), nullable=False)
    drive_title = Column(String(255), nullable=False)
    company_name = Column(String(255), nullable=False)
    one_student_one_offer = Column(Boolean, default=True)
    total_offers = Column(Integer, default=0)
    verified_offers = Column(Integer, default=0)
    status = Column(String(48), default="Active")
    created_at = Column(DateTime, default=datetime.utcnow)


class VaultShare(Base):
    __tablename__ = "vault_shares"

    id = Column(Integer, primary_key=True, index=True)
    offer_id = Column(Integer, ForeignKey("offers.id", ondelete="CASCADE"), nullable=False)
    share_token = Column(String(128), unique=True, index=True, nullable=False)
    access_password_hash = Column(Text, nullable=False)
    expires_at = Column(DateTime, nullable=False)
    created_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    user_email = Column(String(255), nullable=True)
    event_type = Column(String(100), nullable=False)
    ip_address = Column(String(64), default="127.0.0.1")
    details = Column(Text, nullable=True)
    is_alert = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    title = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    category = Column(String(48), default="security")
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
