from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.document_page import DocumentPage
from app.rag.parsers.base import ParsedPage


async def bulk_create_pages(
    db: AsyncSession,
    *,
    document_id: int,
    pages: list[ParsedPage],
) -> int:
    """ParsedPage 리스트를 document_pages 로 영구 저장.

    page_number=None (md/txt 단일 페이지) 인 경우 1 로 통일.
    파서별 metadata 키 차이를 흡수해 누락된 필드는 기본값으로 채움.
    """
    if not pages:
        return 0

    rows = [
        DocumentPage(
            document_id=document_id,
            page_number=p.page_number if p.page_number is not None else 1,
            extracted_text=p.text,
            char_count=int(p.metadata.get("char_count", len(p.text))),
            table_count=int(p.metadata.get("table_count", 0)),
            element_types=dict(p.metadata.get("element_types", {})),
            has_ocr=bool(p.metadata.get("has_ocr", False)),
        )
        for p in pages
    ]
    db.add_all(rows)
    await db.flush()
    return len(rows)


async def list_pages_by_document(
    db: AsyncSession,
    *,
    document_id: int,
) -> list[DocumentPage]:
    stmt = (
        select(DocumentPage)
        .where(DocumentPage.document_id == document_id)
        .order_by(DocumentPage.page_number.asc())
    )
    result = await db.execute(stmt)
    return list(result.scalars().all())
