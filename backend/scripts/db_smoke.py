import asyncio

from app.db.session import AsyncSessionLocal
from app.models.user import User


async def main() -> None:
    async with AsyncSessionLocal() as session:
        user = User(
            email="smoke@example.com",
            password_hash="dummy_hash_for_smoke",
        )
        session.add(user)
        await session.flush()

        print(f"OK — id={user.id}, role={user.role}, created_at={user.created_at}")

        await session.rollback()


if __name__ == "__main__":
    asyncio.run(main())