from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import AccountLocked, EmailAlreadyExists, InvalidCredentials
from app.core.security import (
    create_access_token,
    hash_password,
    verify_password
)

from app.models.user import User
from app.repositories import user_repo
from app.schemas.auth import UserLoginIn, UserSignupIn

MAX_FAILED_LOGIN_ATTEMPTS = 10

async def signup(db: AsyncSession, payload: UserSignupIn) -> tuple[User, str]:
    if await user_repo.get_by_email(db, payload.email):
        raise EmailAlreadyExists

    user = await user_repo.create(
        db,
        email=payload.email,
        password_hash=hash_password(payload.password),
    )

    await db.commit()
    token = create_access_token(user.id)

    return user, token

async def login(db: AsyncSession, payload: UserLoginIn) -> tuple[User, str]:
    user = await user_repo.get_by_email(db, payload.email)
    if user is None:
        raise InvalidCredentials

    if user.failed_login_attempts >= MAX_FAILED_LOGIN_ATTEMPTS:
        raise AccountLocked

    if not verify_password(payload.password, user.password_hash):
        await user_repo.increment_failed_attempts(db, user)
        await db.commit()
        raise InvalidCredentials

    await user_repo.record_successful_login(db, user)
    await db.commit()

    token = create_access_token(user.id)
    return user, token
