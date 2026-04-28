from pathlib import Path

import pdfplumber

from app.rag.parsers.base import ParsedPage

class PdfplumberParser:
    name= "pdfplumber"

    def parse(self, file_path: Path) -> list[ParsedPage]:
        pages: list[ParsedPage] = []
        with pdfplumber.open(str(file_path)) as pdf:
            for i, page in enumerate(pdf.pages, start=1):
                text = page.extract_text() or ""
                tables = page.extract_tables() or []
                tables_md = "\n\n".join(_table_to_markdown(t) for t in tables)
                combined = f"{text}\n\n{tables_md}".strip() if tables_md else text
                pages.append(
                    ParsedPage(
                        page_number=i,
                        text=combined,
                        metadata={
                            "char_count": len(combined),
                            "table_count": len(tables)
                        }
                    )
                )
        return pages
    
def _table_to_markdown(table: list[list[str | None]]) -> str:
    """pdfplumber 표(2D 리스트)를 Markdown 파이프 포맷 문자열로 변환"""

    if not table or not table[0]:
        return ""
    
    normalized: list[list[str]] = []
    for row in table:
        normalized.append([(cell or "").strip() for cell in row])

    width = len(normalized[0])
    for row in normalized:
        while len(row) < width:
            row.append("")

    lines: list[str] = []
    lines.append("| " + " | ".join(normalized[0]) + " |")
    lines.append("| " + " | ".join(["---"] * width) + " |")
    for row in normalized[1:]:
        lines.append("| " + " | ".join(row[:width]) + " |")
    return "\n".join(lines)