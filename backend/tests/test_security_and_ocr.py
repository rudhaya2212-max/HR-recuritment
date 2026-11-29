import pytest
from cryptography.exceptions import InvalidTag

from app.services.ai_engine import (
    analyze_offer_with_ai,
    analyze_website_or_email,
    calculate_take_home,
)
from app.services.ocr_service import extract_text_and_metadata, parse_offer_fields
from app.services.qr_service import generate_qr_base64, generate_qr_data_uri
from app.utils.security import (
    compute_sha256,
    create_access_token,
    decode_access_token,
    decrypt_bytes_aes256_gcm,
    encrypt_bytes_aes256_gcm,
    hash_password,
    verify_password,
)


def test_argon2_password_hashing():
    hashed = hash_password("OfferTrust@2026")
    assert hashed != "OfferTrust@2026"
    assert verify_password("OfferTrust@2026", hashed) is True
    assert verify_password("WrongPassword", hashed) is False


def test_jwt_create_and_decode():
    token = create_access_token({"sub": "candidate@test.edu", "role": "candidate"})
    payload = decode_access_token(token)
    assert payload is not None
    assert payload["sub"] == "candidate@test.edu"
    assert payload["role"] == "candidate"
    assert decode_access_token("invalid.jwt.token") is None


def test_aes256_gcm_roundtrip_and_tamper_detection():
    secret_doc = b"Confidential Offer Letter: CTC INR 18,50,000"
    encrypted = encrypt_bytes_aes256_gcm(secret_doc)
    assert encrypted != secret_doc
    assert decrypt_bytes_aes256_gcm(encrypted) == secret_doc

    tampered = bytearray(encrypted)
    tampered[-1] ^= 0xFF
    with pytest.raises(InvalidTag):
        decrypt_bytes_aes256_gcm(bytes(tampered))


def test_sha256_deterministic():
    d1 = compute_sha256(b"offer-content-v1")
    d2 = compute_sha256(b"offer-content-v1")
    d3 = compute_sha256(b"offer-content-v2")
    assert len(d1) == 64
    assert d1 == d2
    assert d1 != d3


def test_ocr_plain_text_and_field_parsing():
    raw = (
        b"Company: TechNova Solutions Pvt Ltd\n"
        b"Candidate: Riya Patel\n"
        b"Designation: Cloud Engineer\n"
        b"CTC: INR 16,50,000\n"
        b"Joining Date: 2026-08-15\n"
        b"HR Email: priya.nair@technova.io\n"
    )
    text, mode, meta = extract_text_and_metadata(raw, "offer.txt")
    assert mode == "plain-text"
    assert meta["file_extension"] == ".txt"

    parsed = parse_offer_fields(text, "offer.txt")
    assert "TechNova" in parsed["company_name"]
    assert parsed["hr_email"] == "priya.nair@technova.io"
    assert parsed["salary_annual"] == 1650000.0
    assert parsed["joining_date"] == "2026-08-15"


def test_ai_risk_scoring_legit_vs_scam():
    legit = analyze_offer_with_ai(
        raw_text="Official employment offer with standard 60 days notice period.",
        company_name="TechNova Solutions",
        salary_annual=1600000.0,
        currency="INR",
        hr_email="hr@technova.io",
        company_domain_verified=True,
    )
    assert legit["integrity_score"] >= 80
    assert legit["risk_level"] == "Low"

    scam = analyze_offer_with_ai(
        raw_text="Urgent! Pay refundable laptop deposit and registration fee via wire transfer.",
        company_name="Fake Corp",
        salary_annual=7500000.0,
        currency="INR",
        hr_email="fakehr@gmail.com",
        company_domain_verified=False,
    )
    assert scam["integrity_score"] < 40
    assert scam["risk_level"] in ("High", "Critical")
    assert len(scam["risk_explanations"]) >= 2


def test_salary_calculator_and_website_checker():
    sal = calculate_take_home(annual_ctc=1800000.0, currency="INR", bonus_percent=10.0, pf_enabled=True)
    assert sal["fixed_annual"] == 1620000.0
    assert sal["net_monthly_in_hand"] > 0

    bad_site = analyze_website_or_email("http://apex-cyber-jobs.xyz")
    assert bad_site["risk_level"] in ("High", "Critical")


def test_qr_generation_returns_png_data_uri():
    uri = generate_qr_data_uri("OT-2026-8841", "sampletoken123")
    assert uri.startswith("data:image/png;base64,")
    assert generate_qr_base64("https://offertrust.example/verify").startswith("data:image/png;base64,")
