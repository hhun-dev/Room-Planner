"""
청킹단위 : 800
오버랩 : 120
cl100k_base
"""

from __future__ import annotations

from dataclasses import dataclass

import tiktoken

CHUNK_SIZE_TOKENS = 800
CHUNK_OVERLAP_TOKENS = 120
SEPARATORS: list[str] = ["\n\n", "\n", ". ", " "]

_encoder = tiktoken.get_encoding("cl100k_base")

@dataclass
class Chunk:
    text: str
    page_number: int | None
    token_count: int

def _count_tokens(text:str) -> int:
    return len(_encoder.encode(text))

def _split_recursive(text: str, separators: list[str], max_tokens: int) -> list[str]:
    if _count_tokens(text) <= max_tokens:
        return [text] if text.strip() else []
    
    if not separators:
        tokens = _encoder.encode(text)
        return [
            _encoder.decode(tokens[i : i + max_tokens])
            for i in range(0, len(tokens), max_tokens)
        ]
    
    sep, *rest = separators
    pieces: list[str] = []
    for part in text.split(sep):
        pieces.extend(_split_recursive(part, rest, max_tokens))
    return pieces

def _merge_small(pieces: list[str], max_tokens: int) -> list[str] :
    merged: list[str] = []
    buffer = ""
    for piece in pieces:
        candidate = f"{buffer}\n\n{piece}" if buffer else piece
        if _count_tokens(candidate) <= max_tokens:
            buffer = candidate
        else:
            if buffer:
                merged.append(buffer)
            buffer = piece
    
    if buffer :
        merged.append(buffer)
    return merged

def _add_overlap(pieces: list[str], overlap_tokens: int) -> list[str]:
    if overlap_tokens <= 0 or len(pieces) <= 1:
        return pieces
    
    overlapped: list[str] = [pieces[0]]
    for i in range(1, len(pieces)):
        prev_tokens = _encoder.encode(pieces[i - 1])
        prefix = _encoder.decode(prev_tokens[-overlap_tokens:])
        overlapped.append(f"{prefix}{pieces[i]}")
    return overlapped

def chunk_text(
        text: str,
        page_number: int | None = None,
        *,
        max_tokens: int = CHUNK_SIZE_TOKENS,
        overlap_tokens: int = CHUNK_OVERLAP_TOKENS
) -> list[Chunk]:
    if not text.strip():
        return []

    pieces = _split_recursive(text, SEPARATORS, max_tokens)
    pieces = _merge_small(pieces, max_tokens)
    pieces = _add_overlap(pieces, overlap_tokens)

    return [
        Chunk(text=p, page_number=page_number, token_count=_count_tokens(p))
        for p in pieces
    ]