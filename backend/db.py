import os
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker
from sqlalchemy.orm import DeclarativeBase

# 개발: sqlite+aiosqlite:///./app.db  /  운영: postgresql+asyncpg://user:pw@host/db
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite+aiosqlite:///./app.db")

engine = create_async_engine(DATABASE_URL, echo=False, pool_pre_ping=True)
SessionLocal = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

class Base(DeclarativeBase):
    pass

async def get_db():
    async with SessionLocal() as session:
        yield session

async def init_db():
    import models  # noqa: F401  (테이블 등록을 위해 import)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
