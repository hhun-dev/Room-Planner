import tiktoken

from app.rag.chunker import (
    CHUNK_OVERLAP_TOKENS,
    CHUNK_SIZE_TOKENS,
    chunk_text
)

_encoder = tiktoken.get_encoding("cl100k_base")

def test_empty_string_returns_empty_list():
    assert chunk_text("") == []

def test_short_text_returns_single_chunk():
    text = "Hello, world."
    chunks = chunk_text(text)

    assert len(chunks) == 1
    assert chunks[0].text == text
    assert chunks[0].page_number is None
    assert chunks[0].token_count > 0

def test_deterministic_output():
    text = "The quick brown fox jumps over the lazy dog. " * 200

    result1 = chunk_text(text)
    result2 = chunk_text(text)

    assert [c.text for c in result1] == [c.text for c in result2]
    assert [c.token_count for c in result1] == [c.token_count for c in result2]


def test_long_text_chunks_within_token_limit():
    text = "Lorem ipsum dolor sit amet, consectetur adipiscing elit. " * 500
    chunks = chunk_text(text)

    assert len(chunks) > 1
    max_allowed = CHUNK_SIZE_TOKENS + CHUNK_OVERLAP_TOKENS
    for chunk in chunks:
        assert chunk.token_count <= max_allowed


def test_overlap_prefix_matches_previous_chunk_end():
    text = "Lorem ipsum dolor sit amet. " * 500
    overlap = 50
    chunks = chunk_text(text, overlap_tokens=overlap)

    assert len(chunks) >= 2
    prev_tokens = _encoder.encode(chunks[0].text)
    expected_prefix = _encoder.decode(prev_tokens[-overlap:])
    assert chunks[1].text.startswith(expected_prefix)