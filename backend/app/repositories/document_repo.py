from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.document import Document

async def create(
        db: AsyncSession,
        *,
        uploaded_by_user_id: int,
        title: str,
        source_type: str,
        byte_size: int,
) -> Document:
    doc = Document(
        uploaded_by_user_id=uploaded_by_user_id,
        title=title,
        source_type=source_type,
        byte_size=byte_size,
    )
    db.add(doc)
    await db.flush()
    return doc

async def update_status(
        db: AsyncSession,
        *,
        document_id: int,
        status: str,
        page_count: int | None = None,
        used_parser: str | None = None,
        error_message: str | None = None,
) -> None:
    doc = await db.get(Document, document_id)
    if doc is None:
        return
    
    doc.status = status
    if page_count is not None:
        doc.page_count = page_count
    if used_parser is not None:
        doc.used_parser = used_parser
    if error_message is not None:
        doc.error_message = error_message
    await db.flush()

async def get_by_id(db: AsyncSession, document_id: int) -> Document | None:
    return await db.get(Document, document_id)


async def list_by_user(
    db: AsyncSession,
    *,
    user_id: int,
    limit: int = 50,
    offset: int = 0,
) -> list[Document]:
    stmt = (
        select(Document)
        .where(Document.uploaded_by_user_id == user_id)
        .order_by(Document.created_at.desc())
        .limit(limit)
        .offset(offset)
    )
    result = await db.execute(stmt)
    return list(result.scalars().all())


async def delete(db: AsyncSession, document_id: int) -> None:
    doc = await db.get(Document, document_id)
    if doc is None:
        return
    await db.delete(doc)
    await db.flush()