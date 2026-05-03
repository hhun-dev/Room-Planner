from unittest.mock import AsyncMock, MagicMock

import pytest

from app.rag import reranker


@pytest.fixture(autouse=True)
def _reset_client():
    reranker._client = None
    yield
    reranker._client = None


async def test_rerank_empty_chunks_returns_empty():
    result = await reranker.rerank("질문", [], top_n=5)
    assert result == []


async def test_rerank_no_api_key_falls_back_to_slice(monkeypatch):
    monkeypatch.setattr(reranker, "_get_client", lambda: None)
    chunks = [{"content": f"chunk {i}", "id": i} for i in range(10)]

    result = await reranker.rerank("질문", chunks, top_n=3)

    assert len(result) == 3
    assert result == chunks[:3]
    assert "rerank_score" not in result[0]


async def test_rerank_success_reorders_and_attaches_score(monkeypatch):
    chunks = [
        {"content": "first", "id": 1},
        {"content": "second", "id": 2},
        {"content": "third", "id": 3},
    ]

    fake_response = MagicMock()
    fake_response.results = [
        MagicMock(index=2, relevance_score=0.95),
        MagicMock(index=0, relevance_score=0.80),
    ]

    fake_client = MagicMock()
    fake_client.rerank = AsyncMock(return_value=fake_response)
    monkeypatch.setattr(reranker, "_get_client", lambda: fake_client)

    result = await reranker.rerank("질문", chunks, top_n=2)

    assert len(result) == 2
    assert result[0]["id"] == 3
    assert result[0]["rerank_score"] == 0.95
    assert result[1]["id"] == 1
    assert result[1]["rerank_score"] == 0.80
    fake_client.rerank.assert_awaited_once()


async def test_rerank_api_error_falls_back_to_slice(monkeypatch):
    chunks = [{"content": f"chunk {i}", "id": i} for i in range(10)]

    fake_client = MagicMock()
    fake_client.rerank = AsyncMock(side_effect=RuntimeError("API down"))
    monkeypatch.setattr(reranker, "_get_client", lambda: fake_client)

    result = await reranker.rerank("질문", chunks, top_n=3)

    assert len(result) == 3
    assert result == chunks[:3]
    assert "rerank_score" not in result[0]


async def test_rerank_does_not_mutate_input_chunks(monkeypatch):
    chunks = [{"content": "first", "id": 1}, {"content": "second", "id": 2}]

    fake_response = MagicMock()
    fake_response.results = [MagicMock(index=0, relevance_score=0.9)]

    fake_client = MagicMock()
    fake_client.rerank = AsyncMock(return_value=fake_response)
    monkeypatch.setattr(reranker, "_get_client", lambda: fake_client)

    await reranker.rerank("질문", chunks, top_n=1)

    assert "rerank_score" not in chunks[0]
    assert "rerank_score" not in chunks[1]
