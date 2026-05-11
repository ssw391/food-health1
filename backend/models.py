from datetime import datetime
from typing import Optional
from sqlalchemy import String, Integer, DateTime, ForeignKey, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship
from db import Base

class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    nickname: Mapped[str] = mapped_column(String(50), default="")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    # 사용자별 건강수치/프로필도 서버에 저장하고 싶다면 컬럼 추가
    profile_json: Mapped[dict] = mapped_column(JSON, default=lambda: {})
    health_json: Mapped[dict] = mapped_column(JSON, default=lambda: {})
    # 토스 로그인 연동: 토스 userKey (없으면 null — 이메일/비밀번호 가입 유저)
    toss_user_key: Mapped[Optional[int]] = mapped_column(Integer, nullable=True, unique=True, index=True, default=None)
    histories: Mapped[list["AnalysisHistory"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )

class AnalysisHistory(Base):
    __tablename__ = "analysis_history"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, index=True)
    food_name: Mapped[str] = mapped_column(String(120))
    calories: Mapped[int] = mapped_column(Integer, default=0)
    overall_score: Mapped[int] = mapped_column(Integer, default=0)
    gi_level: Mapped[str] = mapped_column(String(10), default="mid")
    result_json: Mapped[dict] = mapped_column(JSON)  # alerts/영양소 등 전체 결과 보존
    user: Mapped[User] = relationship(back_populates="histories")
