from pathlib import Path

from unstructured.documents.elements import Element
from unstructured.partition.pdf import partition_pdf

from app.rag.parsers.base import ParsedPage

class UnstructuredParser:
    name = "unstructured"

    def parse(self, file_path: Path) -> list[ParsedPage]:
        elements: list[Element] = partition_pdf(filename=str(file_path))

        # 페이지별로 그룹화
        by_page: dict[int, list[Element]] = {}
        for el in elements:
            page_num = getattr(el.metadata, "page_number", None) or 1
            if page_num not in by_page:
                by_page[page_num] = []
            by_page[page_num].append(el)

        result: list[ParsedPage] = []
        for page_num in sorted(by_page.keys()):
            elems = by_page[page_num]
            text_parts: list[str] = []
            type_counts: dict[str, int] = {}
            for el in elems:
                if el.text:
                    text_parts.append(el.text)
                cat = el.category or "Unknown"
                type_counts[cat] = type_counts.get(cat, 0) + 1
            text = "\n\n".join(text_parts)
            result.append(
                ParsedPage(
                    page_number=page_num,
                    text=text,
                    metadata={
                        "char_count": len(text),
                        "element_types": type_counts
                    }
                )
            )
        return result