from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.core.exceptions import NotFoundError
from app.repositories import document_repo, page_repo, rag_repo
from app.schemas.rag import (
    ChunkDetailOut,
    ChunkOut,
    EmbeddingDetailOut,
    EmbeddingSampleOut,
    PageOut,
    ParsingDetailOut,
    RagDocumentSummary,
)

EMBEDDING_PREVIEW_DIM = 16


async def list_document_summaries(
    db: AsyncSession,
) -> list[RagDocumentSummary]:
    rows = await rag_repo.list_document_summaries(db)
    return [RagDocumentSummary(**row) for row in rows]


async def get_chunk_detail(
    db: AsyncSession, *, document_id: int
) -> ChunkDetailOut:
    doc = await document_repo.get_by_id(db, document_id)
    if doc is None:
        raise NotFoundError("문서를 찾을 수 없습니다.")
    chunks = await rag_repo.list_chunks_by_document(db, document_id=document_id)
    return ChunkDetailOut(chunks=[ChunkOut.model_validate(c) for c in chunks])


async def get_parsing_detail(
    db: AsyncSession, *, document_id: int
) -> ParsingDetailOut:
    doc = await document_repo.get_by_id(db, document_id)
    if doc is None:
        raise NotFoundError("문서를 찾을 수 없습니다.")
    pages = await page_repo.list_pages_by_document(db, document_id=document_id)
    return ParsingDetailOut(pages=[PageOut.model_validate(p) for p in pages])


async def get_embedding_detail(
    db: AsyncSession, *, document_id: int
) -> EmbeddingDetailOut:
    doc = await document_repo.get_by_id(db, document_id)
    if doc is None:
        raise NotFoundError("문서를 찾을 수 없습니다.")
    samples_raw = await rag_repo.list_embedding_samples(db, document_id=document_id)
    dim = get_settings().embedding_dim
    samples = [
        EmbeddingSampleOut(
            chunk_id=cid,
            preview_vector=vec[:EMBEDDING_PREVIEW_DIM],
            dim=dim,
        )
        for cid, vec in samples_raw
    ]
    return EmbeddingDetailOut(samples=samples)
