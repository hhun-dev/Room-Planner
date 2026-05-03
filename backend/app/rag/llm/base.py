from collections.abc import AsyncIterator
from dataclasses import dataclass
from typing import Literal, Protocol, TypedDict

class ChatTurn(TypedDict):
    role: Literal["user", "assistant"]
    content: str

@dataclass
class LLMResult:
    content: str
    prompt_tokens: int | None = None
    completion_tokens: int | None = None

class LLMProvider(Protocol):
    name: str

    async def complete(
        self,
        system: str,
        messages: list[ChatTurn],
    ) -> LLMResult: ...

    def complete_stream(
        self,
        system: str,
        messages: list[ChatTurn],
    ) -> AsyncIterator[str]: ...
    