import json
from collections.abc import AsyncIterator

from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.models.chat_session import ChatSession
from app.rag import citation, reranker
from app.rag.embedder import embed_texts
from app.rag.llm import get_provider
from app.rag.prompt_builder import build_prompt
from app.repositories import chat_repo, chunk_repo
from app.schemas.chat import (
    ChatMessageIn,
    ChatMessageOut,
    ChatSessionIn,
    CitationOut,
)


def _sse_event(payload: dict) -> str:
    return f"data: {json.dumps(payload, ensure_ascii=False)}\n\n"


def _to_citation_out(c: citation.Citation) -> CitationOut:
    chunk = c.chunk
    return CitationOut(
        marker=c.marker,
        chunk_id=chunk.get("id"),
        document_title=chunk.get("document_title"),
        page=chunk.get("page_number"),
        snippet=chunk.get("content"),
    )


async def create_session_for_user(
    db: AsyncSession,
    *,
    user_id: int,
    payload: ChatSessionIn,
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
    limit: int = 20,
    offset: int = 0,
) -> list[ChatSession]:
    return await chat_repo.list_sessions(
        db, user_id=user_id, limit=limit, offset=offset
    )


async def list_session_messages(
    db: AsyncSession,
    *,
    user_id: int,
    session_id: int,
) -> list[ChatMessageOut] | None:
    session = await chat_repo.get_session_for_user(
        db, session_id=session_id, user_id=user_id
    )
    if session is None:
        return None

    messages = await chat_repo.list_messages(db, session_id=session_id)
    if not messages:
        return []

    msg_ids = [m.id for m in messages]
    citations_by_msg = await chat_repo.list_citations_grouped_by_message(
        db, message_ids=msg_ids
    )

    out: list[ChatMessageOut] = []
    for m in messages:
        if m.role not in ("user", "assistant"):
            continue
        out.append(
            ChatMessageOut(
                id=m.id,
                role=m.role,  # type: ignore[arg-type]
                content=m.content,
                citations=[CitationOut(**c) for c in citations_by_msg.get(m.id, [])],
                created_at=m.created_at,
            )
        )
    return out


async def answer_question(
    db: AsyncSession,
    *,
    user_id: int,
    session_id: int,
    payload: ChatMessageIn,
) -> ChatMessageOut | None:
    session = await chat_repo.get_session_for_user(
        db, session_id=session_id, user_id=user_id
    )
    if session is None:
        return None

    await chat_repo.add_message(
        db,
        session_id=session_id,
        role="user",
        content=payload.content,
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

        extracted = citation.extract_citations(result.content, top_chunks)
        citation_rows = [
            {
                "chunk_id": c.chunk.get("id"),
                "rank": c.rank,
                "similarity": float(c.chunk.get("similarity", 0.0)),
                "rerank_score": c.chunk.get("rerank_score"),
            }
            for c in extracted
        ]
        await chat_repo.bulk_create_citations(
            db, message_id=assistant.id, rows=citation_rows
        )

        await db.commit()
        await db.refresh(assistant)

        return ChatMessageOut(
            id=assistant.id,
            role="assistant",
            content=assistant.content,
            citations=[_to_citation_out(c) for c in extracted],
            created_at=assistant.created_at,
        )

    except Exception:
        await db.rollback()
        raise


async def answer_question_stream(
    db: AsyncSession,
    *,
    user_id: int,
    session_id: int,
    payload: ChatMessageIn,
) -> AsyncIterator[str]:
    # 1. 세션 소유권 검증
    session = await chat_repo.get_session_for_user(
        db, session_id=session_id, user_id=user_id
    )
    if session is None:
        yield _sse_event({"type": "error", "message": "session not found"})
        return

    # 2. LLM provider 검증 
    try:
        provider = get_provider(session.llm_provider)
    except ValueError as e:
        yield _sse_event({"type": "error", "message": str(e)})
        return

    # 3. user 메시지 저장 + early commit — LLM 실패해도 user 입력 저장
    await chat_repo.add_message(
        db,
        session_id=session_id,
        role="user",
        content=payload.content,
    )
    await db.commit()

    try:
        # 4. query embedding
        query_vector = (await embed_texts([payload.content]))[0]

        # 5. retrieve top-K=20 → reranker top-N=5 (Cohere disabled 시 단순 slice)
        settings = get_settings()
        chunks = await chunk_repo.find_similar_chunks(
            db,
            query_embedding=query_vector,
            k=settings.retrieval_top_k,
        )
        top_chunks = await reranker.rerank(
            payload.content, chunks, top_n=settings.rerank_top_n
        )

        # 6. prompt 구성 — system + context 블록 + [^N] 인용 지시
        system, messages = build_prompt(payload.content, top_chunks)

        # 7. LLM streaming — 토큰 단위로 SSE yield하면서 누적
        accumulated: list[str] = []
        async for token in provider.complete_stream(system, messages):
            accumulated.append(token)
            yield _sse_event({"type": "token", "content": token})

        full_content = "".join(accumulated)

        # 8. assistant 메시지 저장 + citation 추출 + 벌크 insert
        assistant = await chat_repo.add_message(
            db,
            session_id=session_id,
            role="assistant",
            content=full_content,
            llm_provider=session.llm_provider,
        )

        extracted = citation.extract_citations(full_content, top_chunks)
        citation_rows = [
            {
                "chunk_id": c.chunk.get("id"),
                "rank": c.rank,
                "similarity": float(c.chunk.get("similarity", 0.0)),
                "rerank_score": c.chunk.get("rerank_score"),
            }
            for c in extracted
        ]
        await chat_repo.bulk_create_citations(
            db, message_id=assistant.id, rows=citation_rows
        )
        await db.commit()
        await db.refresh(assistant)

        # 9. sse 설정
        citations_out = [_to_citation_out(c) for c in extracted]
        final_payload = {
            "type": "final",
            "message_id": assistant.id,
            "citations": [c.model_dump() for c in citations_out],
            "created_at": assistant.created_at.isoformat(),
        }
        yield _sse_event(final_payload)
    except Exception as e:
        # 10. assistant 단계 실패 — rollback + error 이벤트 (user 메시지는 step 3에서 보존)
        await db.rollback()
        yield _sse_event({"type": "error", "message": str(e)})


async def get_user_session(
    db: AsyncSession,
    *,
    user_id: int,
    session_id: int,
) -> ChatSession | None:
    return await chat_repo.get_session_for_user(
        db, session_id=session_id, user_id=user_id
    )
