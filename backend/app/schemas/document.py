from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict


class DocumentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    source_type: Literal["pdf", "md", "txt"]
    byte_size: int
    page_count: int | None
    used_parser: str | None
    status: Literal["pending", "processing", "ready", "failed"]
    error_message: str | None
    created_at: datetime


class DocumentListOut(BaseModel):
    items: list[DocumentOut]


class DocumentChunkOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    chunk_index: int
    content: str
    token_count: int
    page_number: int | None
    created_at: datetime