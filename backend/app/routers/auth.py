from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import EmailAlreadyExists, InvalidCredentials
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
    try:
        _user, token = await auth_service.signup(db, payload)
    except EmailAlreadyExists as e:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="중복된 이메일입니다."
        ) from e
    return TokenOut(access_token=token)

@router.post("/login", response_model=TokenOut)
async def login(payload: UserLoginIn, db: AsyncSession = Depends(get_db)) -> TokenOut:
    try:
        _user, token = await auth_service.login(db, payload)
    except InvalidCredentials as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="아이디 또는 비밀번호를 확인해주세요."
        ) from e
    return TokenOut(access_token=token)