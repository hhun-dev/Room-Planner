from __future__ import annotations

import logging

import cohere

from app.config import get_settings

logger = logging.getLogger(__name__)

MODEL = "rerank-multilingual-v3.0"

_client: cohere.AsyncClient | None = None


def _get_client() -> cohere.AsyncClient | None:
    global _client
    api_key = get_settings().cohere_api_key
    # 빈 문자열도 None 과 동일하게 취급 — .env 의 `COHERE_API_KEY=` 처럼 비워둔 경우.
    if not api_key:
        return None
    if _client is None:
        _client = cohere.AsyncClient(api_key=api_key)
    return _client


async def rerank(
    query: str,
    chunks: list[dict],
    *,
    top_n: int,
) -> list[dict]:
    if not chunks:
        return []

    client = _get_client()
    if client is None:
        logger.info(
            "reranker disabled (COHERE_API_KEY missing), falling back to top-%d slice",
            top_n,
        )
        return chunks[:top_n]

    try:
        response = await client.rerank(
            model=MODEL,
            query=query,
            documents=[chunk["content"] for chunk in chunks],
            top_n=top_n,
        )
    except Exception:
        logger.exception("reranker call failed, falling back to top-%d slice", top_n)
        return chunks[:top_n]

    reranked: list[dict] = []
    for result in response.results:
        chunk = chunks[result.index].copy()
        chunk["rerank_score"] = result.relevance_score
        reranked.append(chunk)
    return reranked