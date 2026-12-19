from datetime import datetime
from typing import Optional
from sqlalchemy import String, Float, DateTime, Text
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    pass


class Enrollment(Base):
    __tablename__ = "enrollments"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[str] = mapped_column(String(100), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    embedding: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class AuthLog(Base):
    __tablename__ = "auth_logs"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    decision: Mapped[str] = mapped_column(String(50), nullable=False)
    score_identity: Mapped[float] = mapped_column(Float, nullable=False)
    score_liveness: Mapped[float] = mapped_column(Float, nullable=False)
    cosine_similarity: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    threshold_identity: Mapped[float] = mapped_column(Float, nullable=False)
    threshold_liveness: Mapped[float] = mapped_column(Float, nullable=False)
    status: Mapped[str] = mapped_column(String(50), nullable=False)
    attack_type: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    test_session: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    test_session_id: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    expected_result: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
