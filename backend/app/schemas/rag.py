from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict


class RagDocumentSummary(BaseModel):
    """문서별 색인 통계 — RAG 결과 페이지 3탭(청킹/파싱/임베딩) 공통 row."""

    document_id: int
    document_title: str
    source_type: Literal["pdf", "md", "txt"]
    status: Literal["pending", "processing", "ready", "failed"]
    used_parser: str | None
    byte_size: int
    page_count: int | None
    chunk_count: int
    total_tokens: int
    avg_tokens: int
    table_count: int
    created_at: datetime


class RagDocumentListOut(BaseModel):
    items: list[RagDocumentSummary]


class ChunkOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    chunk_index: int
    content: str
    token_count: int
    page_number: int | None


class ChunkDetailOut(BaseModel):
    chunks: list[ChunkOut]


class PageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    page_number: int
    extracted_text: str
    char_count: int
    table_count: int
    has_ocr: bool


class ParsingDetailOut(BaseModel):
    pages: list[PageOut]


class EmbeddingSampleOut(BaseModel):
    chunk_id: int
    preview_vector: list[float]  # 앞 16차원
    dim: int  # 실제 차원 (1536)


class EmbeddingDetailOut(BaseModel):
    samples: list[EmbeddingSampleOut]
