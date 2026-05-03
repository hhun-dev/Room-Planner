from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.chat_message import ChatMessage
from app.models.chat_session import ChatSession


async def create_session(
    db: AsyncSession,
    *,
    user_id: int,
    llm: str,
    title: str,
) -> ChatSession:
    session = ChatSession(
        user_id=user_id,
        llm_provider=llm,
        title=title,
    )
    db.add(session)
    await db.flush()
    return session


async def list_sessions(
    db: AsyncSession,
    *,
    user_id: int,
) -> list[ChatSession]:
    stmt = (
        select(ChatSession)
        .where(ChatSession.user_id == user_id)
        .order_by(ChatSession.created_at.desc())
    )
    result = await db.execute(stmt)
    return list(result.scalars().all())


async def get_session_for_user(
    db: AsyncSession,
    *,
    session_id: int,
    user_id: int,
) -> ChatSession | None:
    stmt = select(ChatSession).where(
        ChatSession.id == session_id,
        ChatSession.user_id == user_id,
    )
    result = await db.execute(stmt)
    return result.scalar_one_or_none()


async def add_message(
    db: AsyncSession,
    *,
    session_id: int,
    role: str,
    content: str,
    llm_provider: str | None = None,
    token_count: int | None = None,
) -> ChatMessage:
    message = ChatMessage(
        session_id=session_id,
        role=role,
        content=content,
        llm_provider=llm_provider,
        token_count=token_count,
    )
    db.add(message)
    await db.flush()
    return message


async def list_messages(
    db: AsyncSession,
    *,
    session_id: int,
) -> list[ChatMessage]:
    stmt = (
        select(ChatMessage)
        .where(ChatMessage.session_id == session_id)
        .order_by(ChatMessage.created_at.asc(), ChatMessage.id.asc())
    )
    result = await db.execute(stmt)
    return list(result.scalars().all())