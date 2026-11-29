import logging
from sqlalchemy import create_engine, text
from sqlalchemy.orm import declarative_base, sessionmaker
from app.config import settings

logger = logging.getLogger("offertrust.db")

Base = declarative_base()


def _create_engine_with_fallback():
    # Try PostgreSQL first if configured, otherwise fallback cleanly to SQLite for local hackathon demo
    if settings.DATABASE_URL.startswith("postgresql"):
        try:
            pg_engine = create_engine(settings.DATABASE_URL, pool_pre_ping=True, connect_args={"connect_timeout": 2})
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
