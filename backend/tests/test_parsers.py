from pathlib import Path

import pytest

from app.rag.parsers import (
    ParsedPage,
    get_default_parser_for,
    get_parser,
)
from app.rag.parsers.md import MdParser
from app.rag.parsers.opendataloader_parser import OpenDataLoaderPdfParser
from app.rag.parsers.pdfplumber_parser import PdfplumberParser
from app.rag.parsers.pypdf_parser import PypdfParser
from app.rag.parsers.txt import TxtParser
from app.rag.parsers.unstructured_parser import UnstructuredParser


def test_get_parser_known_names_return_correct_class():
    assert isinstance(get_parser("pypdf"), PypdfParser)
    assert isinstance(get_parser("pdfplumber"), PdfplumberParser)
    assert isinstance(get_parser("unstructured"), UnstructuredParser)
    assert isinstance(get_parser("opendataloader-pdf"), OpenDataLoaderPdfParser)
    assert isinstance(get_parser("md"), MdParser)
    assert isinstance(get_parser("txt"), TxtParser)


def test_get_parser_returns_new_instance_each_call():
    a = get_parser("pypdf")
    b = get_parser("pypdf")
    assert a is not b


def test_get_parser_unknown_raises_value_error():
    with pytest.raises(ValueError, match="Unknown parser"):
        get_parser("nonexistent")


def test_get_parser_name_attribute():
    assert get_parser("pypdf").name == "pypdf"
    assert get_parser("opendataloader-pdf").name == "opendataloader-pdf"
    assert get_parser("md").name == "md"
    assert get_parser("txt").name == "txt"


def test_get_default_parser_for_pdf():
    assert isinstance(get_default_parser_for(Path("sample.pdf")), OpenDataLoaderPdfParser)


def test_get_default_parser_for_md():
    assert isinstance(get_default_parser_for(Path("README.md")), MdParser)


def test_get_default_parser_for_txt():
    assert isinstance(get_default_parser_for(Path("notes.txt")), TxtParser)


def test_get_default_parser_uppercase_extension():
    assert isinstance(get_default_parser_for(Path("DOC.PDF")), OpenDataLoaderPdfParser)


def test_get_default_parser_for_unsupported_raises():
    with pytest.raises(ValueError, match="Unsupported file extension"):
        get_default_parser_for(Path("file.docx"))


def test_txt_parser_returns_single_page(tmp_path: Path):
    file_path = tmp_path / "sample.txt"
    body = "hello world\nsecond line"
    file_path.write_text(body, encoding="utf-8")

    pages = TxtParser().parse(file_path)

    assert len(pages) == 1
    assert isinstance(pages[0], ParsedPage)
    assert pages[0].text == body
    assert pages[0].page_number is None
    assert pages[0].metadata["char_count"] == len(body)


def test_md_parser_returns_single_page(tmp_path: Path):
    file_path = tmp_path / "sample.md"
    body = "# Title\n\nbody text"
    file_path.write_text(body, encoding="utf-8")

    pages = MdParser().parse(file_path)

    assert len(pages) == 1
    assert pages[0].text == body
    assert pages[0].page_number is None


def test_txt_parser_handles_empty_file(tmp_path: Path):
    file_path = tmp_path / "empty.txt"
    file_path.write_text("", encoding="utf-8")

    pages = TxtParser().parse(file_path)

    assert len(pages) == 1
    assert pages[0].text == ""
    assert pages[0].metadata["char_count"] == 0


def test_txt_parser_preserves_korean(tmp_path: Path):
    file_path = tmp_path / "korean.txt"
    body = "안녕하세요. 한글 인코딩 테스트입니다."
    file_path.write_text(body, encoding="utf-8")

    pages = TxtParser().parse(file_path)

    assert pages[0].text == body
