from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class ChatSessionIn(BaseModel):
    llm: Literal["openai", "gemini"] = "openai"
    title: str = Field(default="New chat", max_length=200)


class ChatSessionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    llm_provider: Literal["openai", "gemini"]
    created_at: datetime
    updated_at: datetime


class ChatSessionListOut(BaseModel):
    items: list[ChatSessionOut]


class ChatMessageIn(BaseModel):
    content: str = Field(min_length=1)
    llm: Literal["openai", "gemini"] = "openai"


class CitationOut(BaseModel):
    marker: str
    chunk_id: int | None
    document_title: str | None
    page: int | None
    snippet: str | None


class ChatMessageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    role: Literal["user", "assistant"]
    content: str
    citations: list[CitationOut] = []
    created_at: datetime


class ChatMessageListOut(BaseModel):
    items: list[ChatMessageOut]
