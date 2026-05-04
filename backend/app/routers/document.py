from fastapi import (
    APIRouter,
    Depends,
    File,
    HTTPException,
    Query,
    UploadFile,
    status
)

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import EmptyDocument, UnsupportedFileType
from app.deps import get_current_user, get_db, require_admin
from app.models.user import User
from app.schemas.document import DocumentListOut, DocumentOut
from app.services import document_service

router = APIRouter(prefix="/documents", tags=["documents"])

MAX_UPLOAD_SIZE = 20 * 1024 * 1024 # 20MB

@router.post(
    "/", response_model=DocumentOut, status_code=status.HTTP_201_CREATED
)
async def upload_document(
    file: UploadFile = File(...),
    parser: str | None = Query(None),
    use_ocr: bool = Query(False),
    user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
) -> DocumentOut:
    file_bytes = await file.read()
    if len(file_bytes) > MAX_UPLOAD_SIZE:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"파일이 너무 큽니다.",
        )

    try:
        doc = await document_service.ingest_document(
            db,
            user_id=user.id,
            filename=file.filename or "untitled",
            file_bytes=file_bytes,
            parser_name=parser,
            enable_ocr=use_ocr,
        )

    except UnsupportedFileType as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        ) from e
    except EmptyDocument as e:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(e),
        ) from e
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        ) from e

    return DocumentOut.model_validate(doc)


@router.get("/", response_model=DocumentListOut)
async def list_documents(
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> DocumentListOut:
    docs = await document_service.list_user_documents(
        db, user_id=user.id, limit=limit, offset=offset
    )
    return DocumentListOut(
        items=[DocumentOut.model_validate(d) for d in docs]
    )


@router.get("/{document_id}", response_model=DocumentOut)
async def get_document(
    document_id: int,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> DocumentOut:
    doc = await document_service.get_user_document(
        db, user_id=user.id, document_id=document_id
    )
    if doc is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="문서를 찾을 수 없습니다",
        )
    return DocumentOut.model_validate(doc)


@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_document(
    document_id: int,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> None:
    deleted = await document_service.delete_user_document(
        db, user_id=user.id, document_id=document_id
    )
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="문서를 찾을 수 없습니다",
        )