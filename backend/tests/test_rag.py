from unittest.mock import AsyncMock, MagicMock

import pytest

from app.rag import citation, reranker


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


def test_extract_citations_basic():
    text = "Answer with [^1] and also [^2]."
    chunks = [{"id": 10}, {"id": 20}, {"id": 30}]

    new_text, result = citation.extract_citations(text, chunks)

    assert new_text == text
    assert len(result) == 2
    assert result[0].marker == "[^1]"
    assert result[0].rank == 1
    assert result[0].chunk == {"id": 10}
    assert result[1].marker == "[^2]"
    assert result[1].rank == 2
    assert result[1].chunk == {"id": 20}


def test_extract_citations_deduplicates():
    text = "[^1] then [^2] then [^1] again [^1]."
    chunks = [{"id": 10}, {"id": 20}]

    new_text, result = citation.extract_citations(text, chunks)

    assert [c.rank for c in result] == [1, 2]
    assert new_text == text  # raw 1, 2 가 이미 등장 순서대로라 변경 없음


def test_extract_citations_silent_drop_unknown(caplog):
    text = "Refers to [^5] only."
    chunks = [{"id": 10}]

    with caplog.at_level("WARNING"):
        new_text, result = citation.extract_citations(text, chunks)

    assert result == []
    assert "[^5]" not in new_text
    assert any("non-existent context" in rec.message for rec in caplog.records)


def test_extract_citations_silent_drop_zero_or_negative():
    text = "Should ignore [^0] and not crash."
    chunks = [{"id": 10}]

    new_text, result = citation.extract_citations(text, chunks)

    assert result == []
    assert "[^0]" not in new_text


def test_extract_citations_empty_text():
    assert citation.extract_citations("", [{"id": 10}]) == ("", [])


def test_extract_citations_no_marker():
    text = "plain answer no markers"
    assert citation.extract_citations(text, [{"id": 10}]) == (text, [])


def test_extract_citations_empty_chunks():
    text = "Refers [^1] but no chunks."

    new_text, result = citation.extract_citations(text, [])

    assert result == []
    assert "[^1]" not in new_text


def test_extract_citations_renumbers_in_appearance_order():
    # raw 마커가 3, 1, 2 순서로 등장하면 새 번호는 1, 2, 3 (등장 순서대로).
    text = "Last [^3], first [^1], middle [^2]."
    chunks = [{"id": 10}, {"id": 20}, {"id": 30}]

    new_text, result = citation.extract_citations(text, chunks)

    assert new_text == "Last [^1], first [^2], middle [^3]."
    assert [c.rank for c in result] == [1, 2, 3]
    # chunk 매핑은 raw 번호 기준 — raw=3 → chunks[2], raw=1 → chunks[0], raw=2 → chunks[1].
    assert result[0].chunk == {"id": 30}
    assert result[1].chunk == {"id": 10}
    assert result[2].chunk == {"id": 20}


def test_extract_citations_renumbers_with_jumps():
    # 실전 케이스 — RERANK_TOP_N=20 일 때 LLM 이 [^1][^12][^14][^16][^19] 처럼 점프하는 본문.
    text = "Step1 [^1]. Step2 [^12]. Step3 [^14]. Step4 [^16]. Step5 [^19]."
    chunks = [{"id": i} for i in range(1, 21)]

    new_text, result = citation.extract_citations(text, chunks)

    assert new_text == "Step1 [^1]. Step2 [^2]. Step3 [^3]. Step4 [^4]. Step5 [^5]."
    assert [c.rank for c in result] == [1, 2, 3, 4, 5]


def test_extract_citations_logs_unknown_only_once_per_n(caplog):
    text = "[^9] and [^9] and again [^9]"
    chunks = [{"id": 10}]

    with caplog.at_level("WARNING"):
        citation.extract_citations(text, chunks)

    warnings_for_9 = [r for r in caplog.records if "[^9]" in r.message]
    assert len(warnings_for_9) == 1
