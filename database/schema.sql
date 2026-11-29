-- OFFERTRUST PostgreSQL Schema
-- Verify Every Offer, Protect Every Career.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    password_hash TEXT NOT NULL,
    privacy_password_hash TEXT,
    role VARCHAR(50) NOT NULL DEFAULT 'candidate', -- candidate, hr, company, admin, placement_officer
    company_id INTEGER,
    phone VARCHAR(30),
    mfa_enabled BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    is_approved BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS companies (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    domain VARCHAR(255) UNIQUE NOT NULL,
    domain_verified BOOLEAN DEFAULT FALSE,
    trust_score NUMERIC(5,2) DEFAULT 75.00,
    industry VARCHAR(120),
    headquarters VARCHAR(150),
    is_blacklisted BOOLEAN DEFAULT FALSE,
    blacklist_reason TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS offers (
    id SERIAL PRIMARY KEY,
    offer_uid VARCHAR(64) UNIQUE NOT NULL,
    candidate_id INTEGER REFERENCES users(id),
    company_id INTEGER REFERENCES companies(id),
    hr_id INTEGER REFERENCES users(id),
    company_name VARCHAR(255) NOT NULL,
    candidate_name VARCHAR(255) NOT NULL,
    designation VARCHAR(255) NOT NULL,
    salary_annual NUMERIC(14,2) NOT NULL DEFAULT 0,
    currency VARCHAR(16) DEFAULT 'INR',
    joining_date VARCHAR(64),
    expiry_date VARCHAR(64),
    hr_email VARCHAR(255),
    hr_name VARCHAR(255),
    file_name VARCHAR(255),
    file_hash_sha256 VARCHAR(128),
    encrypted_file_path TEXT,
    ocr_raw_text TEXT,
    ocr_engine_mode VARCHAR(120),
    integrity_score INTEGER DEFAULT 0,
    risk_level VARCHAR(32) DEFAULT 'Medium', -- Low, Medium, High, Critical
    risk_explanations_json TEXT,
    ai_decoder_json TEXT,
    status VARCHAR(48) DEFAULT 'Pending Verification', -- Pending Verification, AI Analyzed, HR Confirmed, Verified, Rejected, Withdrawn, Accepted
    is_duplicate BOOLEAN DEFAULT FALSE,
    duplicate_of_uid VARCHAR(64),
    in_vault BOOLEAN DEFAULT FALSE,
    qr_token VARCHAR(128) UNIQUE,
    revision_number INTEGER DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS offer_revisions (
    id SERIAL PRIMARY KEY,
    offer_id INTEGER REFERENCES offers(id) ON DELETE CASCADE,
    revision_number INTEGER NOT NULL,
    action VARCHAR(100) NOT NULL,
    actor_email VARCHAR(255),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS fraud_reports (
    id SERIAL PRIMARY KEY,
    offer_uid VARCHAR(64),
    reporter_id INTEGER REFERENCES users(id),
    company_name VARCHAR(255) NOT NULL,
    suspicious_email VARCHAR(255),
    suspicious_website VARCHAR(255),
    description TEXT NOT NULL,
    evidence_notes TEXT,
    severity VARCHAR(32) DEFAULT 'High',
    status VARCHAR(48) DEFAULT 'Under Review', -- Under Review, Confirmed Fraud, Dismissed, Appeal Pending
    reviewed_by INTEGER REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS campus_drives (
    id SERIAL PRIMARY KEY,
    university_name VARCHAR(255) NOT NULL,
    drive_title VARCHAR(255) NOT NULL,
    company_name VARCHAR(255) NOT NULL,
    one_student_one_offer BOOLEAN DEFAULT TRUE,
    total_offers INTEGER DEFAULT 0,
    verified_offers INTEGER DEFAULT 0,
    status VARCHAR(48) DEFAULT 'Active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS vault_shares (
    id SERIAL PRIMARY KEY,
    offer_id INTEGER REFERENCES offers(id) ON DELETE CASCADE,
    share_token VARCHAR(128) UNIQUE NOT NULL,
    access_password_hash TEXT NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    created_by INTEGER REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    user_email VARCHAR(255),
    event_type VARCHAR(100) NOT NULL,
    ip_address VARCHAR(64) DEFAULT '127.0.0.1',
    details TEXT,
    is_alert BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS notifications (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    category VARCHAR(48) DEFAULT 'security',
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
