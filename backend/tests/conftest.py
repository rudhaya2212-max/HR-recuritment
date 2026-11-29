import os
import sys
import tempfile
from pathlib import Path
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# Configure isolated SQLite DB and offline deterministic AI mode BEFORE importing app modules
_TEST_TMP = Path(tempfile.mkdtemp(prefix="offertrust_pytest_"))
_TEST_DB = _TEST_TMP / "test_offertrust.db"
_TEST_UPLOADS = _TEST_TMP / "uploads"
_TEST_UPLOADS.mkdir(parents=True, exist_ok=True)

os.environ["DATABASE_URL"] = f"sqlite:///{_TEST_DB.as_posix()}"
os.environ["SQLITE_FALLBACK_URL"] = f"sqlite:///{_TEST_DB.as_posix()}"
os.environ["UPLOAD_DIR"] = str(_TEST_UPLOADS)
os.environ["GEMINI_API_KEY"] = ""

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

from app.config import settings
from app.database import Base, get_db
from app.services.seed_service import seed_initial_data
from main import app


@pytest.fixture(scope="session")
def test_db_engine():
    settings.UPLOAD_DIR = str(_TEST_UPLOADS)
    settings.GEMINI_API_KEY = ""
    engine = create_engine(
        f"sqlite:///{_TEST_DB.as_posix()}",
        connect_args={"check_same_thread": False},
    )
    Base.metadata.create_all(bind=engine)
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

    db = TestingSessionLocal()
    try:
        seed_initial_data(db)
    finally:
        db.close()

    def override_get_db():
        session = TestingSessionLocal()
        try:
            yield session
        finally:
            session.close()

    app.dependency_overrides[get_db] = override_get_db
    yield engine
    app.dependency_overrides.clear()


@pytest.fixture(scope="session")
def client(test_db_engine):
    return TestClient(app)
