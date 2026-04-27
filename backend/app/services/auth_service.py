from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import EmailAlreadyExists, InvalidCredentials
from app.core.security import (
    create_access_token,
    hash_password,
    verify_password
)

from app.models.user import User
from app.repositories import user_repo
from app.schemas.auth import UserLoginIn, UserSignupIn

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
    if user is None or not verify_password(payload.password, user.password_hash):
        raise InvalidCredentials

    token = create_access_token(user.id)
    return user, token