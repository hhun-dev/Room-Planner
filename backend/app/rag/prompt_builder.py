from __future__ import annotations

from app.config import get_settings
from app.rag.llm.base import ChatTurn

# Context 가 비었을 때 LLM 에 명시적으로 거절을 유도하는 placeholder.
_NO_CONTEXT_PLACEHOLDER = (
    "관련 문서를 찾지 못했습니다."
    '답변은 "제공된 문서에서 답을 찾을 수 없습니다."로만 응답하세요.'
)


def _format_context(chunks: list[dict]) -> str:
    if not chunks:
        return _NO_CONTEXT_PLACEHOLDER

    blocks: list[str] = []
    for n, chunk in enumerate(chunks, start=1):
        page = chunk.get("page_number")
        location = f"page {page}" if page is not None else f"chunk #{chunk['chunk_index']}"
        blocks.append(f"[Context {n}] ({location})\n{chunk['content']}")
    return "\n\n".join(blocks)


def build_prompt(
    history: list[ChatTurn],
    chunks: list[dict],
) -> tuple[str, list[ChatTurn]]:
    """history 는 시간순 user/assistant 메시지. 마지막 항목이 현재 사용자 질문이다.
    Multi-turn 컨텍스트를 LLM 에 그대로 전달해 이전 대화 흐름을 이어가게 한다.
    시스템 프롬프트 본문은 settings.system_prompt(.env) 에서 로드 — 코드/git history 에 노출되지 않는다.
    """
    settings = get_settings()
    system = settings.system_prompt.format(context=_format_context(chunks))
    return system, history
