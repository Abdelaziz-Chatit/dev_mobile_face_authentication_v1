import argparse
from pathlib import Path
import sys

from sqlalchemy import inspect

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.db.database import SessionLocal, engine
from app.db.models import AuthLog, Enrollment


def describe_database() -> str:
    if engine.url.get_backend_name() == "sqlite":
        return f"SQLite database: {engine.url.database}"
    return f"{engine.url.get_backend_name()} database from DATABASE_URL"


def verify_database() -> None:
    if engine.url.get_backend_name() == "sqlite":
        database_path = engine.url.database
        if database_path not in (None, ":memory:") and not Path(database_path).is_file():
            raise FileNotFoundError(f"Database file does not exist: {database_path}")

    tables = set(inspect(engine).get_table_names())
    required_tables = {Enrollment.__tablename__, AuthLog.__tablename__}
    missing_tables = required_tables - tables
    if missing_tables:
        missing = ", ".join(sorted(missing_tables))
        raise RuntimeError(f"Database is missing expected tables: {missing}. Nothing was deleted.")


def clear_records(session) -> tuple[int, int]:
    try:
        deleted_auth_logs = session.query(AuthLog).delete(synchronize_session=False)
        deleted_enrollments = session.query(Enrollment).delete(synchronize_session=False)
        session.commit()
        return deleted_enrollments, deleted_auth_logs
    except Exception:
        session.rollback()
        raise


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Delete all enrolled identities and authentication logs, keeping the database schema."
    )
    parser.add_argument(
        "--yes",
        action="store_true",
        help="skip the interactive prompt (explicitly confirm the deletion)",
    )
    args = parser.parse_args()

    verify_database()
    session = SessionLocal()
    try:
        enrollment_count = session.query(Enrollment).count()
        auth_log_count = session.query(AuthLog).count()
    finally:
        session.close()

    print(describe_database())
    print(f"Enrollments to delete: {enrollment_count}")
    print(f"Authentication logs to delete: {auth_log_count}")

    if enrollment_count == 0 and auth_log_count == 0:
        print("The database is already empty.")
        return 0

    if not args.yes:
        try:
            confirmation = input("Type CLEAR to permanently delete these records: ").strip()
        except EOFError:
            confirmation = ""
        if confirmation != "CLEAR":
            print("Confirmation not provided; nothing was deleted.")
            return 1

    session = SessionLocal()
    try:
        deleted_enrollments, deleted_auth_logs = clear_records(session)
    finally:
        session.close()
    print(
        f"Deleted {deleted_enrollments} enrollments and "
        f"{deleted_auth_logs} authentication logs. Database schema was kept."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
