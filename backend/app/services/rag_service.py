from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.models.chat_message import ChatMessage
from app.models.chat_session import ChatSession
from app.rag import reranker
from app.rag.embedder import embed_texts
from app.rag.llm import get_provider
from app.rag.prompt_builder import build_prompt
from app.repositories import chat_repo, chunk_repo
from app.schemas.chat import ChatMessageIn, ChatSessionIn

async def create_session_for_user(
    db: AsyncSession,
    *,
    user_id: int,
    payload: ChatSessionIn
) -> ChatSession:
    session = await chat_repo.create_session(
        db, user_id=user_id, llm=payload.llm, title=payload.title
    )
    await db.commit()
    await db.refresh(session)
    return session

async def list_user_sessions(
    db: AsyncSession,
    *,
    user_id: int,
) -> list[ChatSession]:
    return await chat_repo.list_sessions(db, user_id=user_id)

async def list_session_messages(
    db: AsyncSession,
    *,
    user_id: int,
    session_id: int
) -> list[ChatMessage] | None:
    session = await chat_repo.get_session_for_user(
        db, session_id=session_id, user_id=user_id
    )
    if session is None:
        return None
    return await chat_repo.list_messages(db, session_id=session_id)

async def answer_question(
    db: AsyncSession,
    *,
    user_id: int,
    session_id: int,
    payload: ChatMessageIn
) -> ChatMessage | None:
    session = await chat_repo.get_session_for_user(
        db, session_id=session_id, user_id=user_id
    )
    
    if session is None:
        return None
    
    await chat_repo.add_message(
        db,
        session_id=session_id,
        role="user",
        content=payload.content
    )
    await db.commit()

    try:
        query_vector = (await embed_texts([payload.content]))[0]

        settings = get_settings()
        chunks = await chunk_repo.find_similar_chunks(
            db,
            query_embedding=query_vector,
            k=settings.retrieval_top_k,
        )
        top_chunks = await reranker.rerank(
            payload.content, chunks, top_n=settings.rerank_top_n
        )

        system, messages = build_prompt(payload.content, top_chunks)

        provider = get_provider(session.llm_provider)
        result = await provider.complete(system, messages)

        assistant = await chat_repo.add_message(
            db,
            session_id=session_id,
            role="assistant",
            content=result.content,
            llm_provider=session.llm_provider,
            token_count=result.completion_tokens,
        )
        await db.commit()
        await db.refresh(assistant)
        return assistant

    except Exception:
        await db.rollback()
        raise