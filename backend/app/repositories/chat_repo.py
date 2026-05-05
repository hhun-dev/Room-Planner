from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.chat_message import ChatMessage
from app.models.chat_session import ChatSession
from app.models.message_citation import MessageCitation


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
    limit: int = 20,
    offset: int = 0,
) -> list[ChatSession]:
    stmt = (
        select(ChatSession)
        .where(ChatSession.user_id == user_id)
        .order_by(ChatSession.created_at.desc())
        .limit(limit)
        .offset(offset)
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


async def bulk_create_citations(
    db: AsyncSession,
    *,
    message_id: int,
    rows: list[dict],
) -> int:
    if not rows:
        return 0

    citations = [
        MessageCitation(
            message_id=message_id,
            chunk_id=row["chunk_id"],
            rank=row["rank"],
            similarity=row["similarity"],
            rerank_score=row.get("rerank_score"),
        )
        for row in rows
    ]
    db.add_all(citations)
    await db.flush()
    return len(citations)


async def list_citations_grouped_by_message(
    db: AsyncSession,
    *,
    message_ids: list[int],
) -> dict[int, list[dict]]:
    if not message_ids:
        return {}

    sql = text(
        """
            select mc.message_id, mc.chunk_id, mc.rank,
                   mc.similarity, mc.rerank_score,
                   d.title as document_title,
                   dc.page_number as page,
                   substring(dc.content, 1, 200) as snippet
            from message_citations mc
            left join document_chunks dc on dc.id = mc.chunk_id
            left join documents d on d.id = dc.document_id
            where mc.message_id = any((:msg_ids)::bigint[])
            order by mc.message_id, mc.rank
        """
    )
    result = await db.execute(sql, {"msg_ids": message_ids})

    grouped: dict[int, list[dict]] = {}
    for row in result.all():
        grouped.setdefault(row.message_id, []).append(
            {
                "marker": f"[^{row.rank}]",
                "chunk_id": row.chunk_id,
                "document_title": row.document_title,
                "page": row.page,
                "snippet": row.snippet,
            }
        )
    return grouped