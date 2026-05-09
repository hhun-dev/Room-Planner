from __future__ import annotations

import logging
from collections.abc import AsyncIterator

from openai import APIConnectionError, APIError, AsyncOpenAI, RateLimitError
from tenacity import (
    retry,
    retry_if_exception_type,
    stop_after_attempt,
    wait_exponential,
)

from app.config import get_settings
from app.rag.llm.base import ChatTurn, LLMResult

logger = logging.getLogger(__name__)

MODEL = "gpt-4o-mini"
TEMPERATURE = 0.0

_client: AsyncOpenAI | None = None


def _get_client() -> AsyncOpenAI:
    global _client
    if _client is None:
        _client = AsyncOpenAI(api_key=get_settings().openai_api_key)
    return _client


@retry(
    stop=stop_after_attempt(5),
    wait=wait_exponential(multiplier=1, min=1, max=16),
    retry=retry_if_exception_type((RateLimitError, APIConnectionError, APIError)),
    reraise=True,
)
async def _create_completion(
    system: str,
    messages: list[ChatTurn],
) -> LLMResult:
    client = _get_client()
    payload: list[dict[str, str]] = [{"role": "system", "content": system}]
    for turn in messages:
        payload.append({"role": turn["role"], "content": turn["content"]})

    response = await client.chat.completions.create(
        model=MODEL,
        messages=payload,  # type: ignore[arg-type]
        temperature=TEMPERATURE,
    )
    choice = response.choices[0]
    content = choice.message.content or ""
    usage = response.usage
    cached = (
        usage.prompt_tokens_details.cached_tokens
        if usage and usage.prompt_tokens_details
        else 0
    )
    result = LLMResult(
        content=content,
        prompt_tokens=usage.prompt_tokens if usage else None,
        completion_tokens=usage.completion_tokens if usage else None,
    )
    hit_rate = (100 * cached / usage.prompt_tokens) if usage and usage.prompt_tokens else 0.0
    logger.info(
        "openai completion: model=%s prompt=%s completion=%s cached=%d hit_rate=%.1f%%",
        MODEL,
        result.prompt_tokens,
        result.completion_tokens,
        cached,
        hit_rate,
    )
    return result


async def _stream_completion(
    system: str,
    messages: list[ChatTurn],
) -> AsyncIterator[str | dict[str, int]]:
    client = _get_client()
    payload: list[dict[str, str]] = [{"role": "system", "content": system}]
    for turn in messages:
        payload.append({"role": turn["role"], "content": turn["content"]})

    stream = await client.chat.completions.create(
        model=MODEL,
        messages=payload,  # type: ignore[arg-type]
        temperature=TEMPERATURE,
        stream=True,
        stream_options={"include_usage": True},
    )
    async for chunk in stream:
        # 마지막 chunk: choices=[] 이고 usage 만 채워져 들어옴.
        if chunk.usage:
            cached = (
                chunk.usage.prompt_tokens_details.cached_tokens
                if chunk.usage.prompt_tokens_details
                else 0
            )
            hit_rate = (
                100 * cached / chunk.usage.prompt_tokens
                if chunk.usage.prompt_tokens
                else 0.0
            )
            logger.info(
                "openai stream: model=%s prompt=%s completion=%s cached=%d hit_rate=%.1f%%",
                MODEL,
                chunk.usage.prompt_tokens,
                chunk.usage.completion_tokens,
                cached,
                hit_rate,
            )
            yield {
                "prompt_tokens": chunk.usage.prompt_tokens,
                "completion_tokens": chunk.usage.completion_tokens,
                "cached_tokens": cached,
            }
            continue
        if not chunk.choices:
            continue
        delta = chunk.choices[0].delta.content
        if delta:
            yield delta


class OpenAIProvider:
    name = "openai"

    async def complete(
        self,
        system: str,
        messages: list[ChatTurn],
    ) -> LLMResult:
        return await _create_completion(system, messages)

    async def complete_stream(
        self,
        system: str,
        messages: list[ChatTurn],
    ) -> AsyncIterator[str | dict[str, int]]:
        async for chunk in _stream_completion(system, messages):
            yield chunk
