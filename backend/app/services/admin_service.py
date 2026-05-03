from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import User
from app.repositories import user_repo


async def list_users(
    db: AsyncSession,
    *,
    limit: int = 100,
    offset: int = 0,
) -> list[User]:
    return await user_repo.list_all(db, limit=limit, offset=offset)
