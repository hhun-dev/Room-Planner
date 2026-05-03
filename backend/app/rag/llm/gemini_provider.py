from __future__ import annotations

import logging
from collections.abc import AsyncIterator

import google.generativeai as genai

from app.config import get_settings
from app.rag.llm.base import ChatTurn, LLMResult

logger = logging.getLogger(__name__)

MODEL = "gemini-2.5-flash"
TEMPERATURE = 0.0

_configured = False


def _ensure_configured() -> None:
    global _configured
    if _configured:
        return
    genai.configure(api_key=get_settings().gemini_api_key)
    _configured = True


def _to_gemini_contents(messages: list[ChatTurn]) -> list[dict]:
    role_map = {"user": "user", "assistant": "model"}
    return [
        {"role": role_map[m["role"]], "parts": [{"text": m["content"]}]}
        for m in messages
    ]


def _build_model(system: str) -> genai.GenerativeModel:
    _ensure_configured()
    return genai.GenerativeModel(
        model_name=MODEL,
        system_instruction=system,
        generation_config={"temperature": TEMPERATURE},
    )


class GeminiProvider:
    name = "gemini"

    async def complete(
        self,
        system: str,
        messages: list[ChatTurn],
    ) -> LLMResult:
        model = _build_model(system)
        contents = _to_gemini_contents(messages)
        response = await model.generate_content_async(contents)
        usage = getattr(response, "usage_metadata", None)
        result = LLMResult(
            content=response.text,
            prompt_tokens=usage.prompt_token_count if usage else None,
            completion_tokens=usage.candidates_token_count if usage else None,
        )
        logger.info(
            "gemini completion: model=%s, prompt=%s, completion=%s",
            MODEL,
            result.prompt_tokens,
            result.completion_tokens,
        )
        return result

    async def complete_stream(
        self,
        system: str,
        messages: list[ChatTurn],
    ) -> AsyncIterator[str]:
        model = _build_model(system)
        contents = _to_gemini_contents(messages)
        response = await model.generate_content_async(contents, stream=True)
        async for chunk in response:
            text = getattr(chunk, "text", None)
            if text:
                yield text
