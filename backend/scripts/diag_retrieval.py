"""실패 시나리오 query 의 vector retrieval rank 진단.

#3 영문 PDF retrieval 실패: 영문 chunks 가 한국어 query 에서 어느 rank 에 있나
#6 멀티턴 5단계 실패: STEP 1~5 chunks 가 어느 rank 에 있나

실행: backend/.venv/Scripts/python.exe scripts/diag_retrieval.py
"""
from __future__ import annotations

import asyncio
import io
import sys

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", line_buffering=True)

from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

from app.config import get_settings
from app.rag.embedder import embed_texts
from app.repositories import chunk_repo

QUERIES = [
    ("[#3 영문/KS 책상 깊이]", "영문 사무실 가이드와 KS 규격에서 책상 깊이 권장값이 어떻게 다른가요?"),
    ("[#6 책상 배치 5단계]", "사무실 책상 배치 5단계가 뭐야?"),
]
TOP_K = 50


async def main() -> None:
    settings = get_settings()
    engine = create_async_engine(settings.database_url)
    SessionLocal = async_sessionmaker(engine, expire_on_commit=False)

    for label, q in QUERIES:
        print(f"\n{'='*80}\n{label}\nquery: {q}\n{'-'*80}")
        vec = (await embed_texts([q]))[0]
        async with SessionLocal() as db:
            chunks = await chunk_repo.find_similar_chunks(
                db, query_embedding=vec, k=TOP_K
            )
        for rank, c in enumerate(chunks, 1):
            title = c.get("document_title")
            page = c.get("page_number")
            sim = c.get("similarity")
            content = (c.get("content") or "").replace("\n", " ").strip()[:90]
            print(f"  {rank:2d}. sim={sim:.4f}  {title:35s} p{page}  | {content}…")

    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
