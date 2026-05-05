from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.deps import get_db, require_admin
from app.models.user import User
from app.schemas.rag import (
    ChunkDetailOut,
    EmbeddingDetailOut,
    ParsingDetailOut,
    RagDocumentListOut,
)
from app.services import rag_admin_service

router = APIRouter(prefix="/rag", tags=["rag-admin"])


@router.get("/documents", response_model=RagDocumentListOut)
async def list_documents(
    _user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> RagDocumentListOut:
    items = await rag_admin_service.list_document_summaries(db)
    return RagDocumentListOut(items=items)


@router.get(
    "/documents/{document_id}/chunks", response_model=ChunkDetailOut
)
async def get_document_chunks(
    document_id: int,
    _user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> ChunkDetailOut:
    detail = await rag_admin_service.get_chunk_detail(
        db, document_id=document_id
    )
    if detail is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="문서를 찾을 수 없습니다.",
        )
    return detail


@router.get(
    "/documents/{document_id}/parsing", response_model=ParsingDetailOut
)
async def get_document_parsing(
    document_id: int,
    _user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> ParsingDetailOut:
    detail = await rag_admin_service.get_parsing_detail(
        db, document_id=document_id
    )
    if detail is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="문서를 찾을 수 없습니다.",
        )
    return detail


@router.get(
    "/documents/{document_id}/embedding", response_model=EmbeddingDetailOut
)
async def get_document_embedding(
    document_id: int,
    _user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> EmbeddingDetailOut:
    detail = await rag_admin_service.get_embedding_detail(
        db, document_id=document_id
    )
    if detail is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="문서를 찾을 수 없습니다.",
        )
    return detail
