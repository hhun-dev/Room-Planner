from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.document_chunk import DocumentChunk


async def bulk_create_chunks(
    db: AsyncSession,
    *,
    document_id: int,
    rows: list[dict],
) -> int:
    if not rows:
        return 0

    chunks = [
        DocumentChunk(
            document_id=document_id,
            chunk_index=row["chunk_index"],
            content=row["content"],
            token_count=row["token_count"],
            page_number=row.get("page_number"),
            embedding=row["embedding"],
        )
        for row in rows
    ]
    db.add_all(chunks)
    await db.flush()
    return len(chunks)

# <=> orm 미지원으로 raw sql 사용
async def find_similar_chunks(
    db: AsyncSession,
    *,
    query_embedding: list[float],
    k: int = 20,
    document_ids: list[int] | None = None,
) -> list[dict]:
    sql = text(
        """
            select c.id, c.document_id, c.chunk_index, c.content, c.page_number,
                    d.title as document_title,
                    1 - (c.embedding <=> (:q)::vector) as similarity
            from document_chunks c
            join documents d on d.id = c.document_id
            where ((:doc_ids)::bigint[] is null
                    or c.document_id = any((:doc_ids)::bigint[]))
            order by c.embedding <=> (:q)::vector
            limit :k
        """
    )
    result = await db.execute(
        sql,
        {
            "q": str(query_embedding),
            "doc_ids": document_ids,
            "k": k
        }
    )
    return [dict(row._mapping) for row in result.all()]