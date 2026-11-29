from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import ACTIVE_DB_ENGINE, Base, SessionLocal, engine
from app.routes import admin_routes, ai_routes, auth_routes, campus_routes, offer_routes, vault_routes
from app.services.seed_service import seed_initial_data


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_initial_data(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="OFFERTRUST API",
    description="OFFERTRUST – Verify Every Offer, Protect Every Career. Enterprise Offer Verification & Fraud Shield Platform.",
    version="1.0.0",
    lifespan=lifespan,
)

_allowed_origins = {
    settings.FRONTEND_URL.rstrip("/"),
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
}
if settings.ALLOWED_ORIGINS:
    for origin in settings.ALLOWED_ORIGINS.split(","):
        cleaned = origin.strip().rstrip("/")
        if cleaned:
            _allowed_origins.add(cleaned)

app.add_middleware(
    CORSMiddleware,
    allow_origins=sorted(_allowed_origins),
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

API_PREFIX = "/api/v1"
app.include_router(auth_routes.router, prefix=API_PREFIX)
app.include_router(offer_routes.router, prefix=API_PREFIX)
app.include_router(ai_routes.router, prefix=API_PREFIX)
app.include_router(vault_routes.router, prefix=API_PREFIX)
app.include_router(admin_routes.router, prefix=API_PREFIX)
app.include_router(campus_routes.router, prefix=API_PREFIX)


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "OFFERTRUST",
        "database_engine": ACTIVE_DB_ENGINE,
        "gemini_configured": bool((settings.GEMINI_API_KEY or "").strip()),
        "simulated_integrations": {
            "email_otp": settings.SIMULATE_EMAIL_OTP,
            "domain_dns_check": settings.SIMULATE_DOMAIN_DNS_CHECK,
            "deepfake_detector": settings.SIMULATE_DEEPFAKE_DETECTOR,
        },
    }
