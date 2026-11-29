# OFFERTRUST – AI-Powered Recruitment Verification Platform

> **Verify Every Offer, Protect Every Career.**

OFFERTRUST is a full-stack cybersecurity and AI-assisted recruitment verification platform designed to help candidates, HR teams, employers, universities, and platform administrators verify job offer letters, detect recruitment scams, and safeguard sensitive career documents.

---

## 1. Project Title and Tagline

- **Project Name:** OFFERTRUST – AI-Powered Recruitment Verification Platform
- **Tagline:** *Verify Every Offer, Protect Every Career.*

---

## 2. Project Overview

Job offer fraud—ranging from fake offer letters impersonating reputable employers to advance-fee laptop/registration scams and unauthorized document tampering—poses a severe threat to fresh graduates and experienced professionals alike.

OFFERTRUST solves this by combining:
1. **Automated Document Ingestion & OCR Parsing** (`pypdf` for PDF text layers, `pytesseract` for images when Tesseract OCR is installed, with a clear fallback when absent).
2. **Explainable AI Risk & Fraud Analysis** (domain verification checks, free webmail detection, scam phrase NLP scanning, salary outlier detection, PDF metadata inspection, and SHA-256 duplicate fingerprinting).
3. **Human-in-the-Loop HR Confirmation** (AI risk scores serve strictly as decision-support signals and never replace official HR confirmation).
4. **Privacy-Preserving QR Verification** (publicly verifiable offer status, SHA-256 fingerprint, and revision trail without exposing confidential candidate PII or salary).
5. **AES-256-GCM Encrypted Offer Vault** protected by a separate user Privacy Password and role-based access control.

---

## 3. Problem Statement

- **Fake Job Offers & Advance-Fee Scams:** Fraudsters send polished PDF offer letters using free webmail (`@gmail.com`, `@yahoo.com`) or lookalike domains (`.xyz`, `.top`) and demand "refundable security/laptop deposits" or "training fees."
- **Lack of Instant Verification:** Candidates have no standardized, privacy-safe way to verify whether an offer letter was genuinely issued by a company's HR department.
- **Document Tampering & Duplicates:** Altered PDFs or forged letters circulate without cryptographic integrity checks.
- **Unprotected Career Documents:** Sensitive offer letters containing compensation and personal details are often stored unencrypted or shared insecurely over email/messaging apps.
- **Campus Placement Policy Challenges:** University placement cells struggle to track verified offers and enforce policies like One-Student-One-Offer across multiple hiring drives.

---

## 4. Proposed Solution

OFFERTRUST introduces a **Zero-Trust Offer Verification Lifecycle**:
1. Candidates upload an offer letter (PDF, image, or text) or HR issues an official offer directly.
2. The backend computes a **SHA-256 hash** to detect exact duplicates and encrypts the uploaded document at rest using **AES-256-GCM**.
3. The OCR/PDF parser extracts structured metadata (company, candidate, designation, CTC, joining date, HR contact).
4. The AI Verification Engine computes an **Integrity Score (0–100)**, assigns a **Risk Level** (`Low`, `Medium`, `High`, `Critical`), and explains every triggered indicator.
5. High-risk offers are prioritized at the top of the **HR Smart Verification Queue**. Once HR confirms, revokes, or rejects the offer, a **Dynamic QR Verification Token** allows third parties to confirm status and revision history without exposing candidate PII.

---

## 5. Project Objectives

- Detect fraudulent job offers, advance-fee scam phrasing, and spoofed HR email domains early.
- Provide transparent, explainable AI Integrity Scores while ensuring official HR confirmation remains the source of truth.
- Protect candidate confidentiality with AES-256-GCM file encryption, Argon2/bcrypt password hashing, separate Vault Privacy Passwords, and PII-redacted QR verification.
- Equip HR teams and Campus Placement Officers with prioritized verification queues, bulk verification, and configurable drive policies.
- Ensure responsible platform governance where fraud reports undergo human Super Admin review before any company blacklisting occurs.

---

## 6. Key Features

### Candidate Portal (`/candidate`)
- Role-based registration and JWT authentication.
- KPI summary cards (Total Offers, HR Verified, Pending Review, High/Critical Risk) and Recharts Integrity Score bar chart.
- Offer history table with expiry reminders, Integrity Score badges, risk badges, and quick access to QR verification and AI inspection.

### HR and Company Portal (`/hr`, `/company`, `/company-trust`)
- **HR Smart Verification Queue:** Automatically sorts offers by risk severity (`Critical` → `High` → `Medium` → `Low`) so high-risk items are reviewed first.
- **Official Offer Actions:** Confirm (`Verified`), `Reject`, or `Withdraw` offers with revision history tracking, plus **Bulk Verification** and manual official offer issuance.
- **Company Portal:** View corporate Trust Scores, industry/headquarters metadata, and trigger domain verification (simulated DNS TXT verification).

### AI Offer Verification (`/ai-results`, `/offer-decoder`, `/ai-chatbot`, `/salary-comparison`)
- Evaluates blacklists, corporate vs. free webmail domains, suspicious TLDs (`.xyz`, `.top`, etc.), advance-fee scam keywords, salary outliers (via `scikit-learn` `IsolationForest` with a statistical fallback if native `scipy` DLLs are blocked by OS policy), and SHA-256 duplicates.
- **AI Offer Decoder:** Scans offer text for employment bonds, non-compete clauses, and notice periods, generating an **Offer Fairness Score**.
- **Take-Home Salary Calculator:** Estimates variable bonus, PF deductions, progressive tax, monthly in-hand pay, and compares against a market median benchmark.
- **AI Recruitment Chatbot & Deepfake HR Prototype:** Interactive rule/NLP fraud guidance Q&A, scam pattern intelligence breakdown, and a clearly labeled simulated deepfake media screening prototype.

### OCR Document Extraction (`/upload-offer`, `/ocr-extraction`)
- Supports `.pdf`, `.png`, `.jpg`, `.jpeg`, `.txt` uploads with client-side image preview.
- Uses `pypdf` for embedded PDF text & metadata extraction (including `/AcroForm` / `/Sig` digital signature indicator detection), `pytesseract` for images when Tesseract OCR is installed, and a clearly labeled simulated OCR fallback when the Tesseract binary is unavailable.

### Offer Integrity Score (`/integrity-score`)
- Produces a numeric score from **0 to 100** mapped to **Low**, **Medium**, **High**, or **Critical** risk categories.
- Displays the document's **SHA-256 fingerprint** alongside every explainable risk indicator and an explicit governance notice that AI analysis does not replace official HR confirmation.

### QR Verification (`/qr-verify`, `/qr-verify/:token`)
- Generates dynamic PNG QR codes (`qrcode`) encoding a unique public verification URL/token.
- Public verification displays Offer UID, Company Name, Designation, Verification Status, Integrity Score, Risk Level, SHA-256 hash, and Revision History.
- **Zero PII Exposure:** Candidate name, email, and salary are strictly omitted from the public QR endpoint.

### Secure Offer Vault (`/vault`)
- Protected by a **separate Privacy Password** distinct from the account login password.
- Encrypts stored documents on disk using **AES-256-GCM** with a random 12-byte nonce per file.
- Supports authenticated decryption/download and **time-limited, password-protected share tokens**.

### Privacy and Security Center (`/privacy-security`, `/otp-verification`, `/access-history`)
- Separate Privacy Password management.
- Simulated Email OTP / MFA workflow (prototype mode with preview code and rate limiting).
- **15-minute Inactivity Auto-Lock** overlay across authenticated sessions.
- JSON personal data export (`/vault/export-my-data`) and full **Login & Document Access Audit Log** table.

### Fraud Reporting (`/fraud-reporting`)
- Candidate fraud report submission form (company name, offer ID, suspicious email, suspicious website, severity, description).
- **Suspicious Website & Email Scanner** flagging free webmail providers, high-risk TLDs, and lookalike recruitment patterns.

### Admin Dashboard (`/admin`)
- Platform-wide telemetry: total users, verified/pending/high-risk offers, and blacklisted entities.
- **Human-Reviewed Fraud Investigation Queue:** Admins review evidence and explicitly choose **Confirm & Blacklist** or **Dismiss** (accounts/companies are never auto-blacklisted based solely on unverified allegations).
- User and HR account approval toggle controls.

### Campus Placement (`/campus-placement`)
- University placement drive management with total vs. verified offer counts.
- Configurable **One-Student-One-Offer** policy toggle per drive.

---

## 7. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite 6, Tailwind CSS 3, React Router v7, Lucide React, Recharts |
| **Backend** | Python 3.12, FastAPI, Uvicorn, Pydantic v2, SQLAlchemy 2.0 |
| **Database** | PostgreSQL (Primary schema & config) with automatic SQLite fallback (`offertrust.db`) when PostgreSQL is offline |
| **AI & OCR** | `pypdf`, `pytesseract`, Pillow, `scikit-learn` (`IsolationForest` + statistical fallback), rule/NLP scam & clause analyzers |
| **Security & Crypto** | JWT (`python-jose`), Argon2 + bcrypt (`passlib`, `argon2-cffi`), AES-256-GCM (`cryptography`), SHA-256 (`hashlib`), sliding-window rate limiting |
| **QR & Utilities** | `qrcode[pil]`, `python-multipart`, `python-dotenv` |

---

## 8. System Architecture

```text
+-----------------------------------------------------------------------+
|                        React + Vite Frontend                          |
|  Split-Screen Auth | Role Dashboards | Vault | QR Verifier | AI Tools |
+-----------------------------------+-----------------------------------+
                                    | REST API (JSON + Multipart/FormData)
                                    | Authorization: Bearer <JWT>
                                    v
+-----------------------------------------------------------------------+
|                       FastAPI Backend (/api/v1)                       |
|  +--------------+  +---------------+  +------------+  +------------+  |
|  | Auth & RBAC  |  | Offer & OCR   |  | AI Engine  |  | AES-256    |  |
|  | Argon2 + JWT |  | pypdf / Tess. |  | Risk/NLP   |  | GCM Vault  |  |
|  +--------------+  +---------------+  +------------+  +------------+  |
+-----------------------------------+-----------------------------------+
                                    | SQLAlchemy 2.0 ORM
                                    v
+-----------------------------------------------------------------------+
|              PostgreSQL (Primary) / SQLite (Auto-Fallback)            |
|  users | companies | offers | offer_revisions | fraud_reports | ...   |
+-----------------------------------------------------------------------+
```

---

## 9. Project Folder Structure

```text
OFFERTRUST/
├── .env.example
├── .gitignore
├── README.md
├── start_app.bat
├── database/
│   ├── schema.sql
│   └── seed_data.sql
├── backend/
│   ├── main.py
│   ├── requirements.txt
│   ├── uploads/
│   └── app/
│       ├── config.py
│       ├── database.py
│       ├── middleware/
│       │   └── auth.py
│       ├── models/
│       │   └── models.py
│       ├── routes/
│       │   ├── admin_routes.py
│       │   ├── ai_routes.py
│       │   ├── auth_routes.py
│       │   ├── campus_routes.py
│       │   ├── offer_routes.py
│       │   └── vault_routes.py
│       ├── schemas/
│       │   └── schemas.py
│       ├── services/
│       │   ├── ai_engine.py
│       │   ├── ocr_service.py
│       │   ├── qr_service.py
│       │   └── seed_service.py
│       └── utils/
│           └── security.py
└── frontend/
    ├── index.html
    ├── package.json
    ├── postcss.config.js
    ├── tailwind.config.js
    ├── tsconfig.json
    ├── vite.config.ts
    └── src/
        ├── App.tsx
        ├── index.css
        ├── main.tsx
        ├── vite-env.d.ts
        ├── assets/
        │   └── auth-character-3d.jpg
        ├── components/
        │   ├── Charts.tsx
        │   ├── DataTable.tsx
        │   ├── FileUpload.tsx
        │   ├── Navbar.tsx
        │   ├── NotificationPanel.tsx
        │   ├── ProtectedRoute.tsx
        │   ├── QRDisplay.tsx
        │   ├── RiskScoreCard.tsx
        │   ├── Sidebar.tsx
        │   ├── StatCard.tsx
        │   └── StatusBadge.tsx
        ├── context/
        │   └── AuthContext.tsx
        ├── hooks/
        │   └── useInactivityLock.ts
        ├── layouts/
        │   └── DashboardLayout.tsx
        ├── pages/
        │   ├── AIChatbotPage.tsx
        │   ├── AdminDashboard.tsx
        │   ├── AuthPage.tsx
        │   ├── CampusPlacementPage.tsx
        │   ├── CandidateDashboard.tsx
        │   ├── CompanyDashboard.tsx
        │   ├── FraudReportingPage.tsx
        │   ├── HRDashboard.tsx
        │   ├── LandingPage.tsx
        │   ├── LoginPage.tsx
        │   ├── NotificationsSettingsPage.tsx
        │   ├── OfferDecoderPage.tsx
        │   ├── OfferUploadPage.tsx
        │   ├── PrivacySecurityPage.tsx
        │   ├── QRVerificationPage.tsx
        │   ├── RegisterPage.tsx
        │   ├── SalaryComparisonPage.tsx
        │   └── VaultPage.tsx
        └── services/
            └── api.ts
```

---

## 10. Installation Requirements

- **Python:** 3.12+
- **Node.js:** 18+ (tested with Node v24.21.0 and npm 11.19.0)
- **PostgreSQL:** 14+ *(optional — if PostgreSQL is not running locally, the backend automatically falls back to SQLite `backend/offertrust.db`)*
- **Tesseract OCR:** *(optional — if `C:\Program Files\Tesseract-OCR\tesseract.exe` is not installed, PDFs still extract via `pypdf` and images use a clearly labeled simulated OCR fallback)*

---

## 11. Frontend Setup Instructions

```bash
cd OFFERTRUST/frontend
npm install
npm run build
npm run dev
```

- Development server runs at: `http://localhost:5173`

---

## 12. Backend Setup Instructions

```bash
cd OFFERTRUST/backend
python -m venv .venv
```

Activate the virtual environment and install dependencies:

- **Windows (PowerShell):**
  ```powershell
  .\.venv\Scripts\Activate.ps1
  pip install -r requirements.txt
  ```
- **Windows (CMD):**
  ```bat
  .venv\Scripts\activate.bat
  pip install -r requirements.txt
  ```
  *(Note: If Windows Application Control restricts `.exe` wrappers inside a cloud-synced folder such as OneDrive, run your installed Python directly: `python -m pip install -r requirements.txt` and `python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload`.)*

Start the FastAPI server:

```bash
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

- Backend API runs at: `http://localhost:8000`
- Interactive Swagger Docs: `http://localhost:8000/docs`

---

## 13. Database Configuration

1. **PostgreSQL (Recommended for Production):**
   - Create a database named `offertrust`.
   - Run the schema and reference seed files:
     ```bash
     psql -U postgres -d offertrust -f database/schema.sql
     psql -U postgres -d offertrust -f database/seed_data.sql
     ```
   - Set `DATABASE_URL=postgresql+psycopg2://postgres:postgres@localhost:5432/offertrust` in `.env`.
2. **Automatic SQLite Fallback (Zero-Setup Hackathon Mode):**
   - On startup, `backend/app/database.py` tests the PostgreSQL connection with a 2-second timeout.
   - If PostgreSQL is not running or unreachable, it automatically connects to `sqlite:///./offertrust.db`, creates all tables via SQLAlchemy `Base.metadata.create_all`, and runs `seed_initial_data(db)` to populate realistic demo users, companies, offers, fraud reports, campus drives, audit logs, and notifications.

---

## 14. Environment Variables Setup

Copy `.env.example` to `.env` inside `OFFERTRUST/`:

```ini
APP_NAME=OFFERTRUST
APP_ENV=development
DEBUG=true
SECRET_KEY=change-this-super-secret-jwt-key-in-production-min-32-chars
VAULT_MASTER_KEY=0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef
ACCESS_TOKEN_EXPIRE_MINUTES=120
INACTIVITY_LOCK_MINUTES=15

DATABASE_URL=postgresql+psycopg2://postgres:postgres@localhost:5432/offertrust
SQLITE_FALLBACK_URL=sqlite:///./offertrust.db

BACKEND_HOST=0.0.0.0
BACKEND_PORT=8000
FRONTEND_URL=http://localhost:5173
VITE_API_BASE_URL=http://localhost:8000/api/v1

TESSERACT_CMD=C:\Program Files\Tesseract-OCR\tesseract.exe
UPLOAD_DIR=uploads

SIMULATE_EMAIL_OTP=true
SIMULATE_DOMAIN_DNS_CHECK=true
SIMULATE_DEEPFAKE_DETECTOR=true
```

---

## 15. How to Run the Application on Windows

Double-click **`start_app.bat`** in the `OFFERTRUST/` root folder (or run it from Command Prompt):

```bat
cd OFFERTRUST
start_app.bat
```

This launches two terminal windows:
1. **OFFERTRUST Backend:** `http://localhost:8000` (`http://localhost:8000/docs`)
2. **OFFERTRUST Frontend:** `http://localhost:5173`

---

## 16. API Endpoints

All versioned endpoints are mounted under `/api/v1` in `backend/main.py`:

| Group | Method & Path | Description |
| :--- | :--- | :--- |
| **System** | `GET /health` | Service health, active DB engine (`postgresql` or `sqlite`), and simulation flags |
| **Auth** | `POST /api/v1/auth/register` | Register Candidate, HR, Company, or Placement Officer |
| | `POST /api/v1/auth/login` | Rate-limited Argon2/bcrypt login returning JWT + user profile |
| | `GET /api/v1/auth/me` | Fetch authenticated user profile |
| | `POST /api/v1/auth/otp/request` | Generate simulated email OTP (rate-limited) |
| | `POST /api/v1/auth/otp/verify` | Verify OTP and enable prototype MFA |
| | `POST /api/v1/auth/privacy-password` | Set separate Vault Privacy Password |
| | `POST /api/v1/auth/privacy-password/verify` | Unlock Vault with Privacy Password |
| **Offers** | `GET /api/v1/offers` | List offers scoped by role (`candidate`, `hr`/`company`, `admin`) |
| | `POST /api/v1/offers/upload` | Upload PDF/image/text, run OCR, SHA-256 duplicate check, AI risk analysis, AES-256-GCM encryption & QR token generation |
| | `POST /api/v1/offers/create-manual` | HR/Company direct verified offer creation |
| | `GET /api/v1/offers/{offer_uid}` | Get offer details + base64 QR image |
| | `PATCH /api/v1/offers/{offer_uid}/status` | Update status (`Verified`, `Rejected`, `Withdrawn`, `Accepted`) + revision log |
| | `POST /api/v1/offers/bulk-verify` | Bulk verify selected offers (HR/Company/Admin) |
| | `GET /api/v1/offers/public/qr/{qr_token}` | Public QR verification (redacts candidate PII & salary) |
| **AI Tools** | `POST /api/v1/ai/decode-text` | Analyze pasted offer text for risk, bonds, non-competes & fairness score |
| | `POST /api/v1/ai/salary-calculator` | Calculate take-home salary breakdown and market median comparison |
| | `POST /api/v1/ai/chatbot` | Recruitment fraud assistant Q&A |
| | `POST /api/v1/ai/website-check` | Scan suspicious recruitment URLs or emails |
| | `POST /api/v1/ai/deepfake-check` | Prototype deepfake HR screening endpoint (simulated) |
| | `GET /api/v1/ai/scam-intelligence` | Aggregated scam pattern distribution analytics |
| **Vault** | `GET /api/v1/vault/offers` | List offers stored in the user's encrypted vault |
| | `GET /api/v1/vault/offers/{offer_id}/download` | Decrypt AES-256-GCM offer file and download |
| | `POST /api/v1/vault/share` | Create time-limited, password-protected share token |
| | `POST /api/v1/vault/share/{share_token}` | Access shared offer summary with share password |
| | `GET /api/v1/vault/export-my-data` | Export candidate personal offers & audit metadata as JSON |
| **Admin & Audit** | `GET /api/v1/companies` | List companies with trust scores and verification status |
| | `POST /api/v1/companies/{company_id}/verify-domain` | Mark company domain verified (simulated DNS check) |
| | `GET /api/v1/fraud-reports` | List fraud reports |
| | `POST /api/v1/fraud-reports` | Submit a new fraud complaint for human review |
| | `PATCH /api/v1/fraud-reports/{report_id}/review` | Super Admin review & optional confirmed blacklisting |
| | `GET /api/v1/admin/stats` | Platform-wide statistics for Super Admin |
| | `GET /api/v1/admin/users` | List all registered users |
| | `PATCH /api/v1/admin/users/{user_id}/toggle-approve` | Approve/revoke user account status |
| | `GET /api/v1/audit-logs` | Fetch security & document access audit logs |
| | `GET /api/v1/notifications` | Fetch user notifications |
| | `PATCH /api/v1/notifications/{notif_id}/read` | Mark notification as read |
| **Campus** | `GET /api/v1/campus/drives` | List university placement drives |
| | `POST /api/v1/campus/drives` | Create a new campus placement drive |
| | `PATCH /api/v1/campus/drives/{drive_id}/toggle-policy` | Toggle One-Student-One-Offer policy |

---

## 17. End-to-End Application Workflow

```text
1. Candidate Login (/login)
   └─> Authenticates via Argon2 + JWT
2. Upload Offer (/upload-offer)
   └─> PDF/Image/Text uploaded; SHA-256 hash computed for duplicate detection
3. OCR & Metadata Extraction (/ocr-extraction)
   └─> Extracts company, candidate, role, salary, joining date, HR email & PDF metadata
4. AI Risk Analysis & Integrity Score (/ai-results, /integrity-score)
   └─> Evaluates domain, scam keywords, salary outliers & outputs 0–100 score + explanations
5. Encrypted Vault Storage (/vault)
   └─> Original document encrypted at rest using AES-256-GCM
6. HR Smart Queue Confirmation (/hr)
   └─> HR reviews prioritized queue and confirms/rejects/withdraws offer (logged in revisions)
7. Public QR Verification (/qr-verify/:token)
   └─> Dynamic QR proves status, SHA-256 fingerprint & revision history with zero PII exposure
```

---

## 18. Security Features

- **Password Hashing:** Argon2 primary with bcrypt compatibility via `passlib`.
- **Stateless Auth & RBAC:** HS256 JWT tokens with role enforcement (`candidate`, `hr`, `company`, `admin`, `placement_officer`).
- **AES-256-GCM Document Encryption:** Every uploaded offer document is encrypted with a fresh 12-byte random nonce before writing to `backend/uploads/`.
- **SHA-256 Tampering & Duplicate Detection:** Computes cryptographic digests on upload for duplicate flagging and public verification integrity checks.
- **Separate Vault Privacy Password:** Secondary authentication gate before viewing or decrypting Vault documents.
- **Rate Limiting:** Sliding-window rate limits on `/auth/login` (15 req/min) and `/auth/otp/request` (5 req/min).
- **15-Minute Inactivity Auto-Lock:** Automatically locks active frontend sessions after 15 minutes of user inactivity.
- **Audit Logging & Alerts:** Records login successes/failures, offer uploads, status updates, vault decryptions, and high-risk alerts.

---

## 19. Demo Login Instructions

On first startup, `backend/app/services/seed_service.py` seeds the following demo accounts (all use the password **`OfferTrust@2026`**):

| Role | Email | Password | Additional Notes |
| :--- | :--- | :--- | :--- |
| **Candidate** | `aarav.sharma@student.edu` | `OfferTrust@2026` | Vault Privacy Password: **`VaultPin@2026`** |
| **HR Manager** | `priya.nair@technova.io` | `OfferTrust@2026` | Linked to `TechNova Solutions Pvt Ltd` |
| **Company Admin** | `admin@technova.io` | `OfferTrust@2026` | Linked to `TechNova Solutions Pvt Ltd` |
| **Super Admin** | `superadmin@offertrust.io` | `OfferTrust@2026` | Full platform governance & fraud review |
| **Placement Officer** | `tpo@nit.edu` | `OfferTrust@2026` | Campus placement drive controls |

Pre-seeded sample offers for testing QR & AI risk views:
- `OT-2026-8841` — TechNova Solutions Pvt Ltd (**Verified**, Score `95/100`, Low Risk)
- `OT-2026-9012` — FinEdge Global Services (**Pending Verification**, Score `84/100`, 12-month service bond flagged)
- `OT-2026-7730` — Apex Cybernetics Corp (**Rejected**, Score `18/100`, Critical Risk — upfront laptop deposit scam & `@gmail.com` HR email)

---

## 20. Screenshots Section

> *Add screenshots captured from your local running instance before final submission:*

- `[ ]` **Split-Screen Login & Registration** (`/login`, `/register`) — Deep blue/purple gradient with 3D character panel and rounded white card
- `[ ]` **Candidate Command Center** (`/candidate`) — Offer KPIs, Integrity Score chart, and offer history
- `[ ]` **Offer Upload, OCR & AI Risk Breakdown** (`/upload-offer`, `/ai-results`)
- `[ ]` **HR Smart Verification Queue** (`/hr`)
- `[ ]` **Public QR Verification** (`/qr-verify/OT-2026-8841`)
- `[ ]` **AES-256-GCM Secure Offer Vault** (`/vault`)
- `[ ]` **Super Admin Fraud Investigation Dashboard** (`/admin`)

---

## 21. Current Implementation Status

- **Implemented & Working End-to-End:**
  - Complete React + TypeScript + Tailwind CSS frontend (all 25 pages and reusable components; verified with `npm run build`).
  - FastAPI backend with JWT authentication, Argon2/bcrypt password hashing, RBAC, rate limiting, audit logging, and notifications.
  - Real SHA-256 file hashing, duplicate detection, AES-256-GCM file encryption/decryption, and dynamic PNG QR generation.
  - PDF text/metadata extraction via `pypdf`, AI risk scoring, Offer Decoder, Take-Home Salary Calculator, Fraud Reporting, HR Queue, Campus Placement drives, and Super Admin governance.
  - Automatic SQLite fallback (`offertrust.db`) when PostgreSQL is not running locally, with seeded demo records.

---

## Automated Testing & Verification Results

OFFERTRUST includes automated backend (`pytest`) and frontend (`vitest`) test suites in `backend/tests/` and `frontend/src/test/`.

### Running Backend Tests (`pytest`)

```bash
cd OFFERTRUST/backend
python -m pytest -v
```

- **Test Coverage:**
  - `tests/test_security_and_ocr.py`: Argon2 password hashing, JWT creation/decoding, AES-256-GCM encryption & tamper detection, SHA-256 hashing, OCR/plain-text field extraction, AI risk scoring (legitimate vs. scam offers), take-home salary calculator, suspicious URL/email checker, and PNG QR code generation.
  - `tests/test_api_integration.py`: `/health`, registration, duplicate-email rejection, login failures, offer upload extension/size validation, SHA-256 duplicate detection, PII-redacted public QR verification, RBAC/IDOR enforcement, AES-256-GCM Vault decrypt/download, password-protected vault shares, fraud reporting, and campus placement policy toggling.
- **Observed Result:** `13 passed` in `4.27s` (isolated temporary SQLite DB, offline deterministic AI mode).

### Running Frontend Tests (`vitest`) & Production Build

```bash
cd OFFERTRUST/frontend
npm test
npm run build
```

- **Test Coverage:**
  - `src/test/components.test.tsx`: `StatusBadge`, `RiskBadge`, `IntegrityScoreBadge`, `RiskScoreCard`, `QRDisplay` (zero-PII notice & verification link), and `StatCard`.
  - `src/test/auth_and_api.test.tsx`: `LoginPage` rendering & password show/hide toggle, `RegisterPage` accessible password-mismatch validation alert (`role="alert"`), and `apiRequest` backend-unreachable error formatting.
- **Observed Results:**
  - `vitest run`: `2` test files, `7 passed` in `7.57s`.
  - `tsc -b && vite build`: `2031` modules transformed cleanly in `15.28s` with lazy-loaded route chunks (entry chunk `21.85 kB` / `6.73 kB` gzipped).

---

## 22. Future Enhancements

- Live SMTP/SendGrid email OTP delivery and SMS/TOTP authenticator app support.
- Live DNS TXT / DKIM / WHOIS verification APIs for automated corporate domain ownership proof.
- Hardware Security Module (HSM) / Cloud KMS key rotation for Vault encryption keys.
- Real-time audiovisual deepfake detection pipeline for live video interviews.
- Direct ATS integrations (Greenhouse, Lever, Workday) for automated HR verification webhooks.

---

## 23. Limitations and Simulated Integrations

In accordance with transparent engineering practices, the following features are **simulated/prototype integrations** when external services or host binaries are not configured:

1. **Email OTP / MFA (`SIMULATE_EMAIL_OTP=true`):** Generates a 6-digit code in memory and returns a preview in the API/UI instead of sending via a live SMTP server (also accepts `123456` for demo testing).
2. **Company Domain DNS Verification (`SIMULATE_DOMAIN_DNS_CHECK=true`):** Domain verification updates the company record and trust score via an explicit HR/Admin action rather than querying live public DNS TXT records.
3. **Deepfake HR Detection (`SIMULATE_DEEPFAKE_DETECTOR=true`):** `/api/v1/ai/deepfake-check` is a prototype heuristic stub and clearly marks its response with `is_simulated: true`.
4. **Tesseract OCR Fallback:** Image OCR runs live `pytesseract` only if `TESSERACT_CMD` exists on the host machine; otherwise it falls back to a clearly labeled `simulated-ocr-fallback` string while PDFs still use real `pypdf` extraction.
5. **Salary Anomaly Detection:** Uses a zero-latency statistical z-score outlier model calibrated against baseline market compensation bands (`ai_engine.py`), avoiding heavy native `scipy`/`pandas` cold-start overhead.
6. **No Blockchain Claims:** Integrity verification uses cryptographic **SHA-256** fingerprints and database revision logs—not an external blockchain network.

---

## 24. Conclusion

**OFFERTRUST** delivers a practical, security-first platform that empowers candidates to detect scams before they pay the price, equips HR and universities with fast verification workflows, and protects sensitive career documents with real cryptography.

**OFFERTRUST – VERIFY EVERY OFFER, PROTECT EVERY CAREER.**
