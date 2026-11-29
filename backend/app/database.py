import logging
from sqlalchemy import create_engine, text
from sqlalchemy.orm import declarative_base, sessionmaker
from app.config import settings

logger = logging.getLogger("offertrust.db")

Base = declarative_base()


def _normalize_postgres_url(raw_url: str) -> str:
    url = (raw_url or "").strip()
    if url.startswith("postgres://"):
        return url.replace("postgres://", "postgresql+psycopg2://", 1)
    if url.startswith("postgresql://"):
        return url.replace("postgresql://", "postgresql+psycopg2://", 1)
    return url


def _create_engine_with_fallback():
    db_url = _normalize_postgres_url(settings.DATABASE_URL)
    # Try PostgreSQL first if configured, otherwise fallback cleanly to SQLite for local/ephemeral demo
    if db_url.startswith("postgresql"):
        try:
            pg_engine = create_engine(db_url, pool_pre_ping=True, connect_args={"connect_timeout": 2})
            with pg_engine.connect() as conn:
                conn.execute(text("SELECT 1"))
            logger.info("Connected to PostgreSQL database.")
            return pg_engine, "postgresql"
        except Exception as exc:
            logger.warning(f"PostgreSQL unavailable ({exc}); falling back to local SQLite database.")
    sqlite_engine = create_engine(
        settings.SQLITE_FALLBACK_URL,
        connect_args={"check_same_thread": False},
    )
    return sqlite_engine, "sqlite"


engine, ACTIVE_DB_ENGINE = _create_engine_with_fallback()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
