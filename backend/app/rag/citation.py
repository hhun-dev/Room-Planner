from __future__ import annotations

import logging
import re
from dataclasses import dataclass

logger = logging.getLogger(__name__)

CITATION_PATTERN = re.compile(r"\[\^(\d+)\]")


@dataclass
class Citation:
    marker: str
    rank: int
    chunk: dict


def extract_citations(
    text: str,
    chunks_in_context: list[dict],
) -> tuple[str, list[Citation]]:
    """본문의 [^N] 마커를 등장 순서대로 1, 2, 3 … 로 리매핑하고 Citation 리스트와 함께 반환.

    - 같은 chunk 를 여러 번 인용하면 같은 새 번호를 재사용한다.
    - chunks_in_context (1-based) 범위 밖 마커는 본문에서 제거한다 (LLM 이 잘못 단 마커 노출 방지).
    - retrieval top-N 이 커지면 LLM 이 받은 원본 [Context N] 번호가 흩어져 본문에 [^1][^12][^19] 같이
      점프하는 UX 가 발생. 이 함수가 등장 순서대로 1, 2, 3 … 으로 정렬해 사용자에게 일관된 마커를 제공.
    """
    n_chunks = len(chunks_in_context)
    raw_to_new: dict[int, int] = {}
    seen_invalid: set[int] = set()
    citations: list[Citation] = []

    def _replace(match: re.Match[str]) -> str:
        raw = int(match.group(1))
        if raw < 1 or raw > n_chunks:
            if raw not in seen_invalid:
                logger.warning(
                    "citation marker [^%d] references non-existent context (have %d), removing",
                    raw, n_chunks,
                )
                seen_invalid.add(raw)
            return ""
        new = raw_to_new.get(raw)
        if new is None:
            new = len(raw_to_new) + 1
            raw_to_new[raw] = new
            citations.append(
                Citation(
                    marker=f"[^{new}]",
                    rank=new,
                    chunk=chunks_in_context[raw - 1],
                )
            )
        return f"[^{new}]"

    new_text = CITATION_PATTERN.sub(_replace, text)
    return new_text, citations
