from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Protocol

@dataclass
class ParsedPage:
    page_number: int | None
    text: str
    metadata: dict[str, Any] = field(default_factory=dict)

class BaseParser(Protocol):
    name: str

    def parse(self, file_path: Path) -> list[ParsedPage]: ...