def _login(client, email: str, password: str = "OfferTrust@2026") -> str:
    res = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, res.text
    return res.json()["access_token"]


def test_health_endpoint(client):
    res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "healthy"
    assert body["service"] == "OFFERTRUST"


def test_register_login_and_auth_failures(client):
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "email": "pytest.cand@student.edu",
            "full_name": "Pytest Candidate",
            "password": "StrongPass@2026",
            "role": "candidate",
        },
    )
    assert reg.status_code == 200, reg.text
    token = reg.json()["access_token"]

    # Duplicate registration blocked
    dup = client.post(
        "/api/v1/auth/register",
        json={
            "email": "pytest.cand@student.edu",
            "full_name": "Duplicate",
            "password": "StrongPass@2026",
            "role": "candidate",
        },
    )
    assert dup.status_code == 400

    # Wrong password rejected
    bad_login = client.post(
        "/api/v1/auth/login",
        json={"email": "pytest.cand@student.edu", "password": "WrongPassword"},
    )
    assert bad_login.status_code == 401

    me = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["email"] == "pytest.cand@student.edu"


def test_offer_upload_duplicate_validation_and_qr_privacy(client):
    cand_token = _login(client, "aarav.sharma@student.edu")
    headers = {"Authorization": f"Bearer {cand_token}"}

    # Reject disallowed extension
    bad_ext = client.post(
        "/api/v1/offers/upload",
        headers=headers,
        files={"file": ("malware.exe", b"MZ...", "application/octet-stream")},
    )
    assert bad_ext.status_code == 400

    # Reject empty file
    empty = client.post(
        "/api/v1/offers/upload",
        headers=headers,
        files={"file": ("empty.txt", b"", "text/plain")},
    )
    assert empty.status_code == 400

    # Valid upload -> OCR + AI + SHA-256 + AES-256-GCM + QR
    offer_bytes = (
        b"TechNova Solutions Pvt Ltd\n"
        b"Candidate: Aarav Sharma\n"
        b"Designation: Security Engineer\n"
        b"CTC: INR 19,50,000\n"
        b"HR Email: priya.nair@technova.io\n"
    )
    up = client.post(
        "/api/v1/offers/upload",
        headers=headers,
        files={"file": ("technova_security.txt", offer_bytes, "text/plain")},
    )
    assert up.status_code == 200, up.text
    data = up.json()
    uid = data["offer_uid"]
    qr_token = data["qr_token"]
    assert data["is_duplicate"] is False
    assert data["integrity_score"] >= 80
    assert data["qr_image_base64"].startswith("data:image/png;base64,")

    # Re-upload exact same content -> SHA-256 duplicate flagged
    up_dup = client.post(
        "/api/v1/offers/upload",
        headers=headers,
        files={"file": ("technova_copy.txt", offer_bytes, "text/plain")},
    )
    assert up_dup.status_code == 200
    assert up_dup.json()["is_duplicate"] is True
    assert up_dup.json()["duplicate_of_uid"] == uid

    # Public QR verification must NEVER expose candidate PII or salary
    qr_res = client.get(f"/api/v1/offers/public/qr/{qr_token}")
    assert qr_res.status_code == 200
    qr_body = qr_res.json()
    assert qr_body["offer_uid"] == uid
    assert "candidate_name" not in qr_body
    assert "salary_annual" not in qr_body
    assert "hr_email" not in qr_body


def test_rbac_privacy_and_vault_encryption_flow(client):
    cand_token = _login(client, "aarav.sharma@student.edu")
    other_token = _login(client, "pytest.cand@student.edu", "StrongPass@2026")
    hr_token = _login(client, "priya.nair@technova.io")
    admin_token = _login(client, "superadmin@offertrust.io")

    # Candidate cannot access Admin stats
    assert client.get("/api/v1/admin/stats", headers={"Authorization": f"Bearer {cand_token}"}).status_code == 403
    assert client.get("/api/v1/admin/stats", headers={"Authorization": f"Bearer {admin_token}"}).status_code == 200

    # Candidate cannot confirm an offer (HR/Company/Admin only)
    assert (
        client.patch(
            "/api/v1/offers/OT-2026-9012/status",
            headers={"Authorization": f"Bearer {cand_token}"},
            json={"status": "Verified"},
        ).status_code
        == 403
    )

    # Different candidate cannot read Aarav's private offer (IDOR protection)
    assert (
        client.get(
            "/api/v1/offers/OT-2026-8841",
            headers={"Authorization": f"Bearer {other_token}"},
        ).status_code
        == 403
    )

    # HR confirms offer
    hr_confirm = client.patch(
        "/api/v1/offers/OT-2026-9012/status",
        headers={"Authorization": f"Bearer {hr_token}"},
        json={"status": "Verified", "notes": "Confirmed in pytest"},
    )
    assert hr_confirm.status_code == 200
    assert hr_confirm.json()["status"] == "Verified"

    # Vault privacy password verification + AES-256-GCM decrypt + time-limited share
    assert (
        client.post(
            "/api/v1/auth/privacy-password/verify",
            headers={"Authorization": f"Bearer {cand_token}"},
            json={"privacy_password": "WrongPin"},
        ).status_code
        == 401
    )
    assert (
        client.post(
            "/api/v1/auth/privacy-password/verify",
            headers={"Authorization": f"Bearer {cand_token}"},
            json={"privacy_password": "VaultPin@2026"},
        ).status_code
        == 200
    )

    vault_list = client.get("/api/v1/vault/offers", headers={"Authorization": f"Bearer {cand_token}"})
    assert vault_list.status_code == 200
    assert len(vault_list.json()) >= 1
    first_offer_id = vault_list.json()[0]["id"]

    # Unauthorized candidate cannot download Aarav's vault document
    assert (
        client.get(
            f"/api/v1/vault/offers/{first_offer_id}/download",
            headers={"Authorization": f"Bearer {other_token}"},
        ).status_code
        == 403
    )

    # Create password-protected share and test wrong vs right password
    share_res = client.post(
        "/api/v1/vault/share",
        headers={"Authorization": f"Bearer {cand_token}"},
        json={"offer_id": first_offer_id, "access_password": "ShareSecret99", "expires_hours": 12},
    )
    assert share_res.status_code == 200
    share_token = share_res.json()["share_token"]

    assert (
        client.post(
            f"/api/v1/vault/share/{share_token}",
            json={"access_password": "WrongSharePassword"},
        ).status_code
        == 401
    )
    assert (
        client.post(
            f"/api/v1/vault/share/{share_token}",
            json={"access_password": "ShareSecret99"},
        ).status_code
        == 200
    )


def test_fraud_report_and_campus_drive_flows(client):
    cand_token = _login(client, "aarav.sharma@student.edu")
    tpo_token = _login(client, "tpo@nit.edu")

    rep = client.post(
        "/api/v1/fraud-reports",
        headers={"Authorization": f"Bearer {cand_token}"},
        json={
            "company_name": "ScamHire Ltd",
            "suspicious_email": "hr.scamhire@gmail.com",
            "description": "Requested upfront verification fee.",
            "severity": "Critical",
        },
    )
    assert rep.status_code == 200
    assert rep.json()["status"] == "Under Review"

    drives = client.get("/api/v1/campus/drives", headers={"Authorization": f"Bearer {tpo_token}"})
    assert drives.status_code == 200
    assert len(drives.json()) >= 1
    drive_id = drives.json()[0]["id"]
    toggle = client.patch(f"/api/v1/campus/drives/{drive_id}/toggle-policy", headers={"Authorization": f"Bearer {tpo_token}"})
    assert toggle.status_code == 200
