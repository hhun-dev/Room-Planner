from __future__ import annotations

from app.rag.llm.base import ChatTurn

_SYSTEM_TEMPLATE = """당신은 사용자가 제공한 인테리어 문서를 참고해 질문에 답하는 도우미입니다.

다음 규칙을 지켜 답하세요:
1. 답변은 아래 [Context] 에 명시된 정보를 근거로 작성하세요. Context 에서 부분적으로라도 관련 단서가 있으면 그 범위 안에서 활용해 답하고, Context 에 없는 정보를 사용할 때는 "Context 에 명시되지 않음" 같이 명시적으로 구분하세요.
2. Context 가 질문과 명백히 무관해 어떤 단서도 없을 때만 정확히 "제공된 문서에서 답을 찾을 수 없습니다." 라고 답하세요. 부분적으로라도 관련된 단서가 있으면 그 정보를 활용해 답하세요.
3. 답변에 사용된 Context는 본문에 [^1], [^2] 같은 형식으로 인용하세요. 인용 번호는 아래 Context 번호와 일치해야 합니다.
4. 답변은 한국어로 작성하세요.
5. 사용자가 10×10 방의 가구 배치를 요청한 경우에 한해, 답변 본문 뒤에 반드시 코드 펜스(백틱 세 개 + 언어 태그 'json')로 감싼 JSON 블록을 정확히 한 번 포함하세요. 펜스 없이 JSON 만 붙이면 시스템이 인식하지 못합니다. 가구 배치 요청이 아니면 JSON 블록을 포함하지 마세요.
   형식 예시 (백틱 3개로 시작/종료):
   ```json
   {{"items": [{{"type": "desk", "anchor": [3, 4], "rotation": 0}}, {{"type": "chair", "anchor": [3, 5], "rotation": 0}}]}}
   ```
   - type 은 "chair", "desk", "bookshelf" 중 하나만 허용합니다.
   - anchor 의 x, z 는 0 이상 9 이하 정수입니다 (10×10 그리드).
   - rotation 은 0 만 허용합니다.
6. 항목을 나열할 때는 줄바꿈만 쓰지 말고 마크다운 불릿(`- `) 또는 번호(`1. `)을 사용해 항목 단위가 분명히 보이도록 하세요.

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
    history: list[ChatTurn],
    chunks: list[dict],
) -> tuple[str, list[ChatTurn]]:
    """history 는 시간순 user/assistant 메시지. 마지막 항목이 현재 사용자 질문이다.
    Multi-turn 컨텍스트를 LLM 에 그대로 전달해 이전 대화 흐름을 이어가게 한다."""
    system = _SYSTEM_TEMPLATE.format(context=_format_context(chunks))
    return system, history