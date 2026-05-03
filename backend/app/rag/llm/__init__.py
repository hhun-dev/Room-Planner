from app.rag.llm.base import ChatTurn, LLMProvider, LLMResult
from app.rag.llm.openai_provider import OpenAIProvider


def get_provider(name: str) -> LLMProvider:
    if name == "openai":
        return OpenAIProvider()
    raise ValueError(f"unknown provider: {name}")


__all__ = ["ChatTurn", "LLMProvider", "LLMResult", "get_provider"]
