from pathlib import Path

from app.rag.parsers.base import BaseParser, ParsedPage
from app.rag.parsers.md import MdParser
from app.rag.parsers.opendataloader_parser import OpenDataLoaderPdfParser
from app.rag.parsers.pdfplumber_parser import PdfplumberParser
from app.rag.parsers.pypdf_parser import PypdfParser
from app.rag.parsers.txt import TxtParser
from app.rag.parsers.unstructured_parser import UnstructuredParser

_PARSERS: dict[str, type] = {
    "pypdf": PypdfParser,
    "pdfplumber": PdfplumberParser,
    "unstructured": UnstructuredParser,
    "opendataloader-pdf": OpenDataLoaderPdfParser,
    "md": MdParser,
    "txt": TxtParser
}

_DEFAULT_BY_EXT: dict[str, str] = {
    ".pdf": "opendataloader-pdf",
    ".md": "md",
    ".txt": "txt",
}

def get_parser(name: str) -> BaseParser:
    """이름으로 parser 인스턴스 생성."""

    if name not in _PARSERS:
        available = ", ".join(_PARSERS.keys())
        raise ValueError(f"Unknown parser '{name}'. Available: {available}")
    
    return _PARSERS[name]()

def get_default_parser_for(file_path: Path) -> BaseParser:
    """파일 확장자로 기본 parser 선택"""
    ext = file_path.suffix.lower()
    if ext not in _DEFAULT_BY_EXT:
        raise ValueError(f"Unsupported file extension: {ext}")
    return get_parser(_DEFAULT_BY_EXT[ext])

__all__ = [
    "BaseParser",
    "ParsedPage",
    "get_parser",
    "get_default_parser_for"
]

