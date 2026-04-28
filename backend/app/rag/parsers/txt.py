from pathlib import Path

from app.rag.parsers.base import ParsedPage

class TxtParser:
    name = "txt"

    def parse(self, file_path: Path) -> list[ParsedPage]:
        text = file_path.read_text(encoding="utf-8")
        return [
            ParsedPage(
                page_number=None,
                text=text,
                metadata={"char_count": len(text)},
            )
        ]