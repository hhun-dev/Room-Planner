"""opendataloader-pdf 2.4.x 기반 PDF 파서.

색인은 로컬 PC(JVM 11+)에서 수행. 운영(Render Free)은 retrieval-only.
OCR은 enable_ocr=True 시 활성화되며, 호출자가 별도 hybrid 서버를 띄워야 한다:
    opendataloader-pdf-hybrid --port 5002 --force-ocr --ocr-lang "ko,en"
"""

from __future__ import annotations

import json
import tempfile
from collections import defaultdict
from pathlib import Path
from typing import Any

import opendataloader_pdf  # type: ignore[import-untyped]

from app.rag.parsers.base import ParsedPage
from app.rag.parsers.pdfplumber_parser import _table_to_markdown

_LIST_ITEM_TYPES = {"list-item", "list_item", "listitem", "list item"}
_TABLE_ROW_TYPES = {"row", "table-row", "table_row", "tablerow", "table row"}
_TABLE_CELL_TYPES = {"cell", "table-cell", "table_cell", "tablecell", "table cell"}


class OpenDataLoaderPdfParser:
    name = "opendataloader-pdf"

    def __init__(
        self, *, enable_ocr: bool = False, table_method: str = "default"
    ) -> None:
        self.enable_ocr = enable_ocr
        self.table_method = table_method

    def parse(self, file_path: Path) -> list[ParsedPage]:
        with tempfile.TemporaryDirectory() as out_dir:
            opendataloader_pdf.convert(
                input_path=str(file_path),
                output_dir=out_dir,
                format="json",
                table_method=self.table_method,
                hybrid="docling-fast" if self.enable_ocr else "off",
                quiet=True,
            )
            json_path = Path(out_dir) / f"{file_path.stem}.json"
            with json_path.open(encoding="utf-8") as f:
                data: dict[str, Any] = json.load(f)

        pages_text: dict[int, list[str]] = defaultdict(list)
        pages_types: dict[int, dict[str, int]] = defaultdict(dict)
        pages_table_count: dict[int, int] = defaultdict(int)

        self._walk(
            data.get("kids") or [],
            pages_text=pages_text,
            pages_types=pages_types,
            pages_table_count=pages_table_count,
        )

        total_pages = int(data.get("number of pages") or 0) or (
            max(pages_text.keys(), default=0)
        )
        result: list[ParsedPage] = []
        for page_no in range(1, total_pages + 1):
            text = "".join(pages_text.get(page_no, [])).rstrip()
            result.append(
                ParsedPage(
                    page_number=page_no,
                    text=text,
                    metadata={
                        "char_count": len(text),
                        "table_count": pages_table_count.get(page_no, 0),
                        "element_types": dict(pages_types.get(page_no, {})),
                        "has_ocr": self.enable_ocr,
                    },
                )
            )
        return result

    def _walk(
        self,
        kids: list[dict[str, Any]],
        *,
        pages_text: dict[int, list[str]],
        pages_types: dict[int, dict[str, int]],
        pages_table_count: dict[int, int],
    ) -> None:
        for elem in kids:
            etype = (elem.get("type") or "").lower()
            page_no = int(elem.get("page number") or 1)

            pages_types[page_no][etype] = pages_types[page_no].get(etype, 0) + 1

            recurse_children = self._handle_element(
                etype=etype,
                elem=elem,
                page_no=page_no,
                pages_text=pages_text,
                pages_table_count=pages_table_count,
            )

            if recurse_children:
                self._walk(
                    elem.get("kids") or [],
                    pages_text=pages_text,
                    pages_types=pages_types,
                    pages_table_count=pages_table_count,
                )

    def _handle_element(
        self,
        *,
        etype: str,
        elem: dict[str, Any],
        page_no: int,
        pages_text: dict[int, list[str]],
        pages_table_count: dict[int, int],
    ) -> bool:
        """element를 처리하고 자식 재귀 여부를 반환한다."""
        if etype == "heading":
            content = _content(elem)
            if content:
                pages_text[page_no].append(f"# {content}\n\n")
            return True
        if etype in ("paragraph", "caption", "formula"):
            content = _content(elem)
            if content:
                pages_text[page_no].append(f"{content}\n\n")
            return True
        if etype == "list":
            items = self._collect_list_items(elem)
            if items:
                pages_text[page_no].append(
                    "\n".join(f"- {it}" for it in items) + "\n\n"
                )
            return False
        if etype == "table":
            rows_2d = self._table_to_2d(elem)
            md = _table_to_markdown(rows_2d) if rows_2d else ""
            if md:
                pages_text[page_no].append(md + "\n\n")
            pages_table_count[page_no] += 1
            return False
        if etype in ("image", "picture"):
            return False
        content = _content(elem)
        if content:
            pages_text[page_no].append(f"{content}\n\n")
        return True

    def _collect_list_items(self, list_elem: dict[str, Any]) -> list[str]:
        items: list[str] = []
        children = list_elem.get("list items") or list_elem.get("kids") or []
        for child in children:
            ctype = (child.get("type") or "").lower()
            if ctype and ctype not in _LIST_ITEM_TYPES:
                continue
            text = _content(child) or _flatten_text(child.get("kids") or [])
            if text:
                items.append(text)
        return items

    def _table_to_2d(self, table_elem: dict[str, Any]) -> list[list[str | None]]:
        rows_2d: list[list[str | None]] = []
        rows_src = table_elem.get("rows") or table_elem.get("kids") or []
        for row in rows_src:
            rtype = (row.get("type") or "").lower()
            if rtype and rtype not in _TABLE_ROW_TYPES:
                continue
            cells: list[str | None] = []
            cells_src = row.get("cells") or row.get("kids") or []
            for cell in cells_src:
                ctype = (cell.get("type") or "").lower()
                if ctype and ctype not in _TABLE_CELL_TYPES:
                    continue
                text = _content(cell) or _flatten_text(cell.get("kids") or [])
                cells.append(text)
            if cells:
                rows_2d.append(cells)
        return rows_2d


def _content(elem: dict[str, Any]) -> str:
    return (elem.get("content") or "").strip()


def _flatten_text(kids: list[dict[str, Any]]) -> str:
    parts: list[str] = []
    for elem in kids:
        text = _content(elem)
        if text:
            parts.append(text)
        nested = _flatten_text(elem.get("kids") or [])
        if nested:
            parts.append(nested)
    return " ".join(parts)
