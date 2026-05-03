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
) -> list[Citation]:
    seen: set[int] = set()
    citations: list[Citation] = []

    for match in CITATION_PATTERN.finditer(text):
        n = int(match.group(1))
        if n in seen:
            continue
        if n < 1 or n > len(chunks_in_context):
            logger.warning(
                "citation marker [^%d] references non-existent context (have %d)",
                n,
                len(chunks_in_context),
            )
            seen.add(n)
            continue
        seen.add(n)
        citations.append(
            Citation(
                marker=match.group(0),
                rank=n,
                chunk=chunks_in_context[n - 1],
            )
        )

    return citations
