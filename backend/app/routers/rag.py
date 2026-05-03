from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.deps import get_current_user, get_db
from app.models.user import User
from app.schemas.chat import (
    ChatMessageIn,
    ChatMessageListOut,
    ChatMessageOut,
    ChatSessionIn,
    ChatSessionListOut,
    ChatSessionOut,
)
from app.services import rag_service

router = APIRouter(prefix="/chat", tags=["chat"])

@router.post(
    "/sessions",
    response_model=ChatSessionOut,
    status_code=status.HTTP_201_CREATED
)
async def create_session(
    payload: ChatSessionIn,
    user:User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
) -> ChatSessionOut:
    session = await rag_service.create_session_for_user(
        db, user_id=user.id, payload=payload
    )
    return ChatSessionOut.model_validate(session)

@router.get("/sessions", response_model=ChatSessionListOut)
async def list_sessions(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ChatSessionListOut:
    sessions = await rag_service.list_user_sessions(db, user_id=user.id)
    return ChatSessionListOut(
        items=[ChatSessionOut.model_validate(s) for s in sessions]
    )

@router.get(
    "/sessions/{session_id}/messages",
    response_model=ChatMessageListOut,
)
async def list_messages(
    session_id: int,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ChatMessageListOut:
    messages = await rag_service.list_session_messages(
        db, user_id=user.id, session_id=session_id
    )
    if messages is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="세션을 찾을 수 없습니다.",
        )
    return ChatMessageListOut(items=messages)


@router.post(
    "/sessions/{session_id}/messages",
    response_model=ChatMessageOut,
    status_code=status.HTTP_201_CREATED,
)
async def post_message(
    session_id: int,
    payload: ChatMessageIn,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ChatMessageOut:
    try:
        message = await rag_service.answer_question(
            db,
            user_id=user.id,
            session_id=session_id,
            payload=payload,
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(e),
        ) from e

    if message is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="세션을 찾을 수 없습니다.",
        )
    return message


@router.post("/sessions/{session_id}/messages/stream")
async def post_message_stream(
    session_id: int,
    payload: ChatMessageIn,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> StreamingResponse:
    return StreamingResponse(
        rag_service.answer_question_stream(
            db,
            user_id=user.id,
            session_id=session_id,
            payload=payload,
        ),
        media_type="text/event-stream",
    )