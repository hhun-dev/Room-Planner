from pathlib import Path

from pypdf import PdfReader

from app.rag.parsers.base import ParsedPage

class PypdfParser:
    name = "pypdf"

    def parse(self, file_path: Path) -> list[ParsedPage]:
        reader = PdfReader(str(file_path))
        pages: list[ParsedPage] = []

        for i, page in enumerate(reader.pages, start=1):
            text = page.extract_text() or ""
            pages.append(
                ParsedPage(
                    page_number=i,
                    text=text,
                    metadata={"char_count": len(text)},
                )
            )
        return pages