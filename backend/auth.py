import os
from datetime import datetime, timedelta
from typing import Optional
from fastapi import Depends, HTTPException, Header
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from passlib.context import CryptContext
from jose import jwt, JWTError
try:
    from dotenv import load_dotenv
    load_dotenv()
except Exception:
    pass

from db import get_db
from models import User

JWT_SECRET = os.getenv("JWT_SECRET", "").strip()
if (
    not JWT_SECRET
    or JWT_SECRET == "dev-only-change-me"
    or "여기에_위에서_생성한_랜덤문자열_붙여넣기" in JWT_SECRET
):
    raise RuntimeError("JWT_SECRET 환경변수가 설정되지 않았습니다. 서버를 시작할 수 없어요.")
JWT_REFRESH_SECRET = os.getenv("JWT_REFRESH_SECRET", "").strip() or JWT_SECRET
JWT_ALG = "HS256"
JWT_EXP_HOURS = int(os.getenv("JWT_EXP_HOURS", "168"))  # 7일
JWT_REFRESH_EXP_HOURS = int(os.getenv("JWT_REFRESH_EXP_HOURS", "720"))  # 30일

pwd_ctx = CryptContext(schemes=["bcrypt"], deprecated="auto")

def hash_password(raw: str) -> str:
    return pwd_ctx.hash(raw)

def verify_password(raw: str, hashed: str) -> bool:
    try:
        return pwd_ctx.verify(raw, hashed)
    except Exception:
        return False

def create_access_token(user_id: int) -> str:
    now = datetime.utcnow()
    return jwt.encode(
        {"sub": str(user_id), "type": "access", "iat": now, "exp": now + timedelta(hours=JWT_EXP_HOURS)},
        JWT_SECRET, algorithm=JWT_ALG,
    )

def create_refresh_token(user_id: int) -> str:
    now = datetime.utcnow()
    return jwt.encode(
        {"sub": str(user_id), "type": "refresh", "iat": now, "exp": now + timedelta(hours=JWT_REFRESH_EXP_HOURS)},
        JWT_REFRESH_SECRET, algorithm=JWT_ALG,
    )

def decode_refresh_token(token: str) -> int:
    try:
        payload = jwt.decode(token, JWT_REFRESH_SECRET, algorithms=[JWT_ALG])
        if payload.get("type") != "refresh":
            raise ValueError("invalid token type")
        return int(payload["sub"])
    except Exception:
        raise HTTPException(status_code=401, detail="리프레시 토큰이 유효하지 않아요. 다시 로그인해 주세요.")

async def _resolve_user(authorization: Optional[str], db: AsyncSession) -> User:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="로그인이 필요해요.")
    token = authorization.split(" ", 1)[1].strip()
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALG])
        if payload.get("type") != "access":
            raise ValueError("invalid token type")
        user_id = int(payload["sub"])
    except (JWTError, KeyError, ValueError):
        raise HTTPException(status_code=401, detail="세션이 만료됐어요. 다시 로그인해 주세요.")
    user = (await db.execute(select(User).where(User.id == user_id))).scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=401, detail="계정을 찾을 수 없어요.")
    return user

async def get_current_user(
    authorization: Optional[str] = Header(default=None),
    db: AsyncSession = Depends(get_db),
) -> User:
    return await _resolve_user(authorization, db)

async def get_optional_user(
    authorization: Optional[str] = Header(default=None),
    db: AsyncSession = Depends(get_db),
) -> Optional[User]:
    if not authorization:
        return None
    try:
        return await _resolve_user(authorization, db)
    except HTTPException:
        return None
