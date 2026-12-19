from sqlalchemy import create_engine, inspect
from sqlalchemy.orm import sessionmaker

from ..config import CONFIG
from .models import Base

engine = create_engine(CONFIG.database_url, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


def _migrate_sqlite_schema() -> None:
    if not str(engine.url).startswith("sqlite"):
        return

    with engine.begin() as connection:
        inspector = inspect(connection)
        if "auth_logs" not in inspector.get_table_names():
            return

        existing_columns = {column["name"] for column in inspector.get_columns("auth_logs")}
        if "attack_type" not in existing_columns:
            connection.exec_driver_sql("ALTER TABLE auth_logs ADD COLUMN attack_type VARCHAR(100)")
        if "test_session" not in existing_columns:
            connection.exec_driver_sql("ALTER TABLE auth_logs ADD COLUMN test_session VARCHAR(100)")
        if "test_session_id" not in existing_columns:
            connection.exec_driver_sql("ALTER TABLE auth_logs ADD COLUMN test_session_id VARCHAR(100)")
        if "expected_result" not in existing_columns:
            connection.exec_driver_sql("ALTER TABLE auth_logs ADD COLUMN expected_result VARCHAR(50)")
        if "cosine_similarity" not in existing_columns:
            connection.exec_driver_sql("ALTER TABLE auth_logs ADD COLUMN cosine_similarity FLOAT")


def init_db() -> None:
    Base.metadata.create_all(bind=engine)
    _migrate_sqlite_schema()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
