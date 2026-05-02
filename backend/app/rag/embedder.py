from __future__ import annotations

import logging 
from collections.abc import Iterable

from openai import APIConnectionError, APIError, AsyncOpenAI, RateLimitError
from tenacity import (
    retry,
    retry_if_exception_type,
    stop_after_attempt,
    wait_exponential
)

from app.config import get_settings

logger = logging.getLogger(__name__)

EMBEDDING_BATCH_SIZE = 100
COST_PER_1M_TOKENS_USD = 0.02  # text-embedding-3-small 추정치

_client: AsyncOpenAI | None = None

def _get_client() -> AsyncOpenAI:
    global _client
    if _client is None:
        _client = AsyncOpenAI(api_key=get_settings().openai_api_key)
    return _client

def _batched(items: list[str], n: int) -> Iterable[list[str]]:
    for i in range(0, len(items), n):
        yield items[i : i + n]

@retry(
    stop=stop_after_attempt(5),
    wait=wait_exponential(multiplier=1, min=1, max=16),
    retry=retry_if_exception_type((RateLimitError, APIConnectionError, APIError)),
    reraise=True
)
async def _embed_batch(texts: list[str], model: str) -> tuple[list[list[float]], int]:
    client = _get_client()
    response = await client.embeddings.create(model=model, input=texts)
    vectors = [item.embedding for item in response.data]
    return vectors, response.usage.total_tokens

async def embed_texts(texts: list[str]) -> list[list[float]]:
    if not texts:
        return []
    
    model = get_settings().embedding_model
    all_vectors: list[list[float]] = []
    total_tokens = 0

    for batch in _batched(texts, EMBEDDING_BATCH_SIZE):
        vectors, used_tokens = await _embed_batch(batch, model)
        all_vectors.extend(vectors)
        total_tokens += used_tokens

    cost_usd = total_tokens * COST_PER_1M_TOKENS_USD / 1_000_000
    logger.info(
        "embedding completed: n_texts=%d, tokens=%d, cost=$%.6f",
        len(texts),
        total_tokens,
        cost_usd
    )
    return all_vectors