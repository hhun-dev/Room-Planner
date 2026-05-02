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