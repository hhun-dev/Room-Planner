from __future__ import annotations

from app.rag.llm.base import ChatTurn

_SYSTEM_TEMPLATE = """당신은 사용자가 제공한 인테리어 문서를 참고해 질문에 답하는 도우미입니다.

다음 규칙을 지켜 답하세요:
1. 답변은 반드시 아래 [Context]에 포함된 정보로만 구성하세요. 문서에 없는 내용은 추측하지 마세요.
2. 문서에서 답을 찾을 수 없으면 정확히 "제공된 문서에서 답을 찾을 수 없습니다." 라고만 답하세요.
3. 답변에 사용된 Context는 본문에 [^1], [^2] 같은 형식으로 인용하세요. 인용 번호는 아래 Context 번호와 일치해야 합니다.
4. 답변은 한국어로 작성하세요.

{context}
"""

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
    question: str,
    chunks: list[dict],
) -> tuple[str, list[ChatTurn]]:
    system = _SYSTEM_TEMPLATE.format(context=_format_context(chunks))
    messages: list[ChatTurn] = [{"role": "user", "content": question}]
    return system, messages