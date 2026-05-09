import json
import logging
import re
from collections.abc import AsyncIterator

from sqlalchemy.ext.asyncio import AsyncSession

logger = logging.getLogger(__name__)

from app.config import get_settings
from app.core.exceptions import NotFoundError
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


# fenced(```json ... ```) 와 raw({"items":[...]}) 두 패턴 모두 대응.
# raw 패턴은 nested braces 1단계 까지만 허용 (items 안의 객체들).
_LAYOUT_FENCED_RE = re.compile(r"```json\s*(\{.*?\})\s*```", re.DOTALL)
_LAYOUT_RAW_RE = re.compile(r'\{\s*"items"\s*:\s*\[[\s\S]*?\]\s*\}')


def _extract_layout_and_clean(content: str) -> tuple[dict | None, str]:
    """LLM 응답에서 layout JSON 을 꺼내고, 그 부분을 본문에서 제거한 cleaned 텍스트를 함께 반환.

    매치 실패 시 layout=None + 원본 그대로. 매치되더라도 JSON 파싱이 실패하면
    화면 노출 방지를 위해 매치 영역은 본문에서 떼어낸다.
    """
    match = _LAYOUT_FENCED_RE.search(content) or _LAYOUT_RAW_RE.search(content)
    if not match:
        return None, content

    raw_json = match.group(1) if match.lastindex else match.group(0)
    layout: dict | None = None
    try:
        parsed = json.loads(raw_json)
        if isinstance(parsed, dict) and isinstance(parsed.get("items"), list):
            layout = {"items": parsed["items"]}
    except json.JSONDecodeError:
        layout = None

    cleaned = (content[: match.start()] + content[match.end() :])
    # 매치 자리에 빈 줄이 과하게 남는 경우 정리.
    cleaned = re.sub(r"\n{3,}", "\n\n", cleaned).strip()
    return layout, cleaned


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
) -> list[ChatMessageOut]:
    session = await chat_repo.get_session_for_user(
        db, session_id=session_id, user_id=user_id
    )
    if session is None:
        raise NotFoundError("세션을 찾을 수 없습니다.")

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
) -> ChatMessageOut:
    session = await chat_repo.get_session_for_user(
        db, session_id=session_id, user_id=user_id
    )
    if session is None:
        raise NotFoundError("세션을 찾을 수 없습니다.")

    # 첫 사용자 질문이면 세션 제목을 그 질문으로 자동 설정.
    existing = await chat_repo.list_messages(db, session_id=session_id)
    if len(existing) == 0:
        session.title = " ".join(payload.content.split())[:80] or session.title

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
        # 진단용: 검색 결과가 0 이면 LLM 이 "제공된 문서에서 답을 찾을 수 없습니다." 만 답한다.
        top_sim = chunks[0]["similarity"] if chunks else None
        logger.info(
            "RAG retrieved chunks=%d top_sim=%s query_len=%d",
            len(chunks), top_sim, len(payload.content),
        )
        top_chunks = await reranker.rerank(
            payload.content, chunks, top_n=settings.rerank_top_n
        )

        # Multi-turn: 최근 user/assistant 6 메시지(=3턴) 만 LLM 에 컨텍스트로 전달.
        # list_messages 는 시간순 asc 정렬이므로 [-6:] 가 가장 최근.
        all_messages = await chat_repo.list_messages(db, session_id=session_id)
        recent = [m for m in all_messages if m.role in ("user", "assistant")][-6:]
        history = [{"role": m.role, "content": m.content} for m in recent]

        system, messages = build_prompt(history, top_chunks)

        provider = get_provider(session.llm_provider)
        result = await provider.complete(system, messages)

        final_content, extracted = citation.extract_citations(result.content, top_chunks)

        assistant = await chat_repo.add_message(
            db,
            session_id=session_id,
            role="assistant",
            content=final_content,
            llm_provider=session.llm_provider,
            token_count=result.completion_tokens,
        )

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

    # 3. user 메시지 저장 + early commit — LLM 실패해도 user 입력 저장.
    #    첫 사용자 질문이면 그 내용을 세션 제목으로 자동 설정 (사이드바 표시용).
    existing = await chat_repo.list_messages(db, session_id=session_id)
    if len(existing) == 0:
        session.title = " ".join(payload.content.split())[:80] or session.title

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
        # 진단용: 검색 결과가 0 이면 LLM 이 "제공된 문서에서 답을 찾을 수 없습니다." 만 답한다.
        top_sim = chunks[0]["similarity"] if chunks else None
        logger.info(
            "RAG retrieved chunks=%d top_sim=%s query_len=%d",
            len(chunks), top_sim, len(payload.content),
        )
        top_chunks = await reranker.rerank(
            payload.content, chunks, top_n=settings.rerank_top_n
        )

        # 6. prompt 구성 — system + context 블록 + [^N] 인용 지시
        #    Multi-turn: 최근 user/assistant 6 메시지(=3턴) 까지만 LLM 에 컨텍스트로 전달.
        all_messages = await chat_repo.list_messages(db, session_id=session_id)
        recent = [m for m in all_messages if m.role in ("user", "assistant")][-6:]
        history = [{"role": m.role, "content": m.content} for m in recent]
        system, messages = build_prompt(history, top_chunks)

        # 7. LLM streaming — 토큰 단위로 SSE yield하면서 누적.
        #    OpenAI provider 는 마지막 chunk 로 usage dict 를 yield 한다 (caching 가시화용).
        accumulated: list[str] = []
        usage: dict[str, int] | None = None
        async for chunk in provider.complete_stream(system, messages):
            if isinstance(chunk, dict):
                usage = chunk
                continue
            accumulated.append(chunk)
            yield _sse_event({"type": "token", "content": chunk})

        full_content = "".join(accumulated)

        # 8. layout JSON 추출 → 본문 정리 → 인용 마커 리매핑 순으로 후처리.
        #    layout 추출은 LLM 이 펜스를 빠뜨리고 raw JSON 만 내는 경우가 잦아 fenced→raw fallback.
        #    citation.extract_citations 는 본문 [^N] 마커를 등장 순서대로 1, 2, 3 … 로 리매핑한다
        #    (RERANK_TOP_N 이 커지면 [^1][^12][^19] 같은 점프가 발생하는 UX 문제 해결).
        layout, cleaned_content = _extract_layout_and_clean(full_content)
        final_content, extracted = citation.extract_citations(cleaned_content, top_chunks)

        # 9. assistant 메시지 + citations 저장 — 후처리까지 끝낸 final_content 한 번에 commit.
        assistant = await chat_repo.add_message(
            db,
            session_id=session_id,
            role="assistant",
            content=final_content,
            llm_provider=session.llm_provider,
        )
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

        citations_out = [_to_citation_out(c) for c in extracted]
        final_payload = {
            "type": "final",
            "message_id": assistant.id,
            "content": final_content,
            "citations": [c.model_dump() for c in citations_out],
            "created_at": assistant.created_at.isoformat(),
            "layout": layout,
            "prompt_tokens": usage["prompt_tokens"] if usage else None,
            "completion_tokens": usage["completion_tokens"] if usage else None,
            "cached_tokens": usage["cached_tokens"] if usage else None,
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
) -> ChatSession:
    session = await chat_repo.get_session_for_user(
        db, session_id=session_id, user_id=user_id
    )
    if session is None:
        raise NotFoundError("세션을 찾을 수 없습니다.")
    return session
