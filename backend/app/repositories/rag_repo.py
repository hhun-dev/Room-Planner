from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.document_chunk import DocumentChunk


async def list_document_summaries(db: AsyncSession) -> list[dict]:
    """문서 + 청크 + 페이지 통계를 한 쿼리로 집계.

    - chunks: COUNT/SUM/AVG token_count
    - pages: SUM table_count (파싱 단계 표 누적)
    documents.page_count 는 파서가 채운 값을 그대로 사용.
    """
    sql = text(
        """
            select
                d.id as document_id,
                d.title as document_title,
                d.source_type,
                d.status,
                d.used_parser,
                d.byte_size,
                d.page_count,
                d.created_at,
                coalesce(c.chunk_count, 0)::int as chunk_count,
                coalesce(c.total_tokens, 0)::int as total_tokens,
                coalesce(round(c.avg_tokens), 0)::int as avg_tokens,
                coalesce(p.table_count, 0)::int as table_count
            from documents d
            left join (
                select document_id,
                       count(*) as chunk_count,
                       sum(token_count) as total_tokens,
                       avg(token_count) as avg_tokens
                from document_chunks
                group by document_id
            ) c on c.document_id = d.id
            left join (
                select document_id, sum(table_count) as table_count
                from document_pages
                group by document_id
            ) p on p.document_id = d.id
            order by d.created_at desc
        """
    )
    result = await db.execute(sql)
    return [dict(row._mapping) for row in result.all()]


async def list_chunks_by_document(
    db: AsyncSession,
    *,
    document_id: int,
) -> list[DocumentChunk]:
    stmt = (
        select(DocumentChunk)
        .where(DocumentChunk.document_id == document_id)
        .order_by(DocumentChunk.chunk_index.asc())
    )
    result = await db.execute(stmt)
    return list(result.scalars().all())


async def list_embedding_samples(
    db: AsyncSession,
    *,
    document_id: int,
    limit: int = 6,
) -> list[tuple[int, list[float]]]:
    """앞 N 청크의 (chunk_id, embedding 전체) 반환.

    임베딩 slice (앞 8차원) 는 호출자(service) 에서 처리.
    pgvector 컬럼은 asyncpg 가 list[float] 로 디시리얼라이즈.
    """
    stmt = (
        select(DocumentChunk.id, DocumentChunk.embedding)
        .where(DocumentChunk.document_id == document_id)
        .order_by(DocumentChunk.chunk_index.asc())
        .limit(limit)
    )
    result = await db.execute(stmt)
    return [(row[0], list(row[1])) for row in result.all()]
