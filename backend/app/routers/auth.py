from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.deps import get_db
from app.schemas.auth import TokenOut, UserLoginIn, UserSignupIn
from app.services import auth_service

router = APIRouter(prefix="/auth", tags=["auth"])

@router.post(
    "/signup",
    response_model=TokenOut,
    status_code=status.HTTP_201_CREATED,
)
async def signup(payload: UserSignupIn, db: AsyncSession = Depends(get_db)) -> TokenOut:
    _user, token = await auth_service.signup(db, payload)
    return TokenOut(access_token=token)

@router.post("/login", response_model=TokenOut)
async def login(payload: UserLoginIn, db: AsyncSession = Depends(get_db)) -> TokenOut:
    _user, token = await auth_service.login(db, payload)
    return TokenOut(access_token=token)
