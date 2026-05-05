import tempfile
from pathlib import Path

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import EmptyDocument, UnsupportedFileType
from app.models.document import Document
from app.rag.chunker import Chunk, chunk_text
from app.rag.embedder import embed_texts
from app.rag.parsers import BaseParser, ParsedPage, get_default_parser_for, get_parser
from app.rag.parsers.opendataloader_parser import OpenDataLoaderPdfParser
from app.repositories import chunk_repo, document_repo, page_repo

"""MVP, 추후 확장"""
_SUPPORTED_EXT = {".pdf", ".md", ".txt"}

def _chunk_all_pages(pages: list[ParsedPage]) -> list[Chunk]:
    all_chunks: list[Chunk] = []
    for page in pages:
        all_chunks.extend(chunk_text(page.text, page_number=page.page_number))
    return all_chunks

def _build_chunk_rows(chunks: list[Chunk], vectors: list[list[float]]) -> list[dict]:
    return [
        {
            "chunk_index": i,
            "content": chunk.text,
            "token_count": chunk.token_count,
            "page_number": chunk.page_number,
            "embedding": vector,
        }
        for i, (chunk, vector) in enumerate(zip(chunks, vectors, strict=True))
    ]

async def ingest_document(
        db: AsyncSession,
        *,
        user_id: int,
        filename: str,
        file_bytes: bytes,
        parser_name: str | None,
        enable_ocr: bool = False,
) -> Document:
    ext = Path(filename).suffix.lower()
    if ext not in _SUPPORTED_EXT:
        raise UnsupportedFileType(f"지원하지 않는 파일 형식입니다: {ext}")
    source_type = ext.lstrip(".")

    doc = await document_repo.create(
        db,
        uploaded_by_user_id=user_id,
        title=Path(filename).stem,
        source_type=source_type,
        byte_size=len(file_bytes)
    )
    await db.commit()

    try:
        await document_repo.update_status(
            db, document_id=doc.id, status="processing"
        )
        await db.commit()

        with tempfile.TemporaryDirectory() as tmp_dir:
            tmp_path = Path(tmp_dir) / filename
            tmp_path.write_bytes(file_bytes)

            parser: BaseParser
            if ext == ".pdf" and parser_name in (None, "opendataloader-pdf"):
                parser = OpenDataLoaderPdfParser(enable_ocr=enable_ocr)
            elif parser_name:
                parser = get_parser(parser_name)
            else:
                parser = get_default_parser_for(tmp_path)

            pages = parser.parse(tmp_path)

        if not pages:
            raise EmptyDocument("문서에서 텍스트를 추출하지 못했습니다.")

        # 파싱 산출물 저장 — chunking 이전 원본 텍스트 + 페이지별 메타.
        await page_repo.bulk_create_pages(db, document_id=doc.id, pages=pages)

        chunks = _chunk_all_pages(pages)
        if not chunks:
            raise EmptyDocument("청킹 후 남은 텍스트가 없습니다.")
        
        vectors = await embed_texts([c.text for c in chunks])
        rows = _build_chunk_rows(chunks, vectors)

        await chunk_repo.bulk_create_chunks(db, document_id=doc.id, rows=rows)

        numbered = [p.page_number for p in pages if p.page_number is not None]
        page_count = max(numbered) if numbered else None

        await document_repo.update_status(
            db,
            document_id=doc.id,
            status="ready",
            page_count=page_count,
            used_parser=parser.name
        )

        await db.commit()
        await db.refresh(doc)
        return doc
    
    except Exception as e: 
        await db.rollback()
        await document_repo.update_status(
            db,
            document_id=doc.id,
            status="failed",
            error_message=str(e)[:500],
        
        )
        await db.commit()
        raise

async def list_user_documents(
    db: AsyncSession, *, user_id: int, limit: int, offset: int
) -> list[Document]:
    return await document_repo.list_by_user(
        db, user_id=user_id, limit=limit, offset=offset
    )


async def get_user_document(
    db: AsyncSession, *, user_id: int, document_id: int
) -> Document | None:
    doc = await document_repo.get_by_id(db, document_id)
    if doc is None or doc.uploaded_by_user_id != user_id:
        return None
    return doc


async def delete_user_document(
    db: AsyncSession, *, user_id: int, document_id: int
) -> bool:
    doc = await document_repo.get_by_id(db, document_id)
    if doc is None or doc.uploaded_by_user_id != user_id:
        return False
    await document_repo.delete(db, document_id)
    await db.commit()
    return True