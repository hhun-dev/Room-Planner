from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import User

async def get_by_email(db: AsyncSession, email: str) -> User | None:
    result = await db.execute(select(User).where(User.email == email))
    return result.scalar_one_or_none()

async def get_by_id(db: AsyncSession, user_id: int) -> User | None:
    return await db.get(User, user_id)

async def create(db:AsyncSession, *, email:str, password_hash:str) -> User:
    user = User(email=email, password_hash=password_hash)
    db.add(user)
    await db.flush()
    return user


async def list_all(
    db: AsyncSession,
    *,
    limit: int = 100,
    offset: int = 0,
) -> list[User]:
    stmt = (
        select(User)
        .order_by(User.created_at.desc())
        .limit(limit)
        .offset(offset)
    )
    result = await db.execute(stmt)
    return list(result.scalars().all())


async def record_successful_login(db: AsyncSession, user: User) -> None:
    """로그인 성공: last_login_at 갱신 + 실패 카운트 0 reset."""
    user.last_login_at = datetime.now(timezone.utc)
    user.failed_login_attempts = 0
    await db.flush()


async def increment_failed_attempts(db: AsyncSession, user: User) -> int:
    """로그인 실패: 카운트 +1 후 현재 값 반환."""
    user.failed_login_attempts += 1
    await db.flush()
    return user.failed_login_attempts