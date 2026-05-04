"""3개 parser로 같은 PDF를 돌려 측정 데이터를 수집한다.

사용법:
    cd backend
    python scripts/benchmark_parsers.py samples/tech_doc.pdf
    python scripts/benchmark_parsers.py samples/tech_doc.pdf > /tmp/bench.md
"""

from __future__ import annotations

import argparse
import sys
import time
import tracemalloc
from dataclasses import dataclass
from pathlib import Path

from app.rag.parsers import get_parser
from app.rag.parsers.base import ParsedPage


PARSERS_TO_TEST = ["pypdf", "pdfplumber", "unstructured", "opendataloader-pdf"]
SAMPLE_TEXT_LEN = 200


@dataclass
class BenchmarkResult:
    parser_name: str
    pages: int = 0
    total_chars: int = 0
    table_count: int = 0
    elapsed_seconds: float = 0.0
    peak_memory_mb: float = 0.0
    sample_text: str = ""
    error: str | None = None


def count_tables(parser_name: str, pages: list[ParsedPage]) -> int:
    if parser_name == "pdfplumber":
        return sum(p.metadata.get("table_count", 0) for p in pages)
    if parser_name == "unstructured":
        return sum(
            p.metadata.get("element_types", {}).get("Table", 0)
            for p in pages
        )
    if parser_name == "opendataloader-pdf":
        return sum(p.metadata.get("table_count", 0) for p in pages)
    return 0


def run_one(parser_name: str, pdf_path: Path) -> BenchmarkResult:
    result = BenchmarkResult(parser_name=parser_name)
    tracemalloc.start()
    start = time.perf_counter()
    try:
        parser = get_parser(parser_name)
        pages = parser.parse(pdf_path)
        result.pages = len(pages)
        result.total_chars = sum(
            p.metadata.get("char_count", len(p.text)) for p in pages
        )
        result.table_count = count_tables(parser_name, pages)
        if pages:
            sample = pages[0].text[:SAMPLE_TEXT_LEN].replace("\n", " ")
            result.sample_text = sample
    except Exception as e:
        result.error = f"{type(e).__name__}: {e}"
    finally:
        result.elapsed_seconds = time.perf_counter() - start
        _, peak = tracemalloc.get_traced_memory()
        result.peak_memory_mb = peak / (1024 * 1024)
        tracemalloc.stop()
    return result


def render_markdown(results: list[BenchmarkResult], pdf_name: str) -> str:
    lines = [
        f"# Benchmark: `{pdf_name}`",
        "",
        "| Parser | Pages | Chars | Tables | Time (s) | Peak mem (MB) | Error |",
        "|---|---:|---:|---:|---:|---:|---|",
    ]
    for r in results:
        lines.append(
            f"| {r.parser_name} | {r.pages} | {r.total_chars} | "
            f"{r.table_count} | {r.elapsed_seconds:.2f} | "
            f"{r.peak_memory_mb:.1f} | {r.error or '-'} |"
        )
    lines.append("")
    lines.append("## Sample (first 200 chars of page 1)")
    lines.append("")
    for r in results:
        lines.append(f"### {r.parser_name}")
        lines.append("")
        lines.append("```")
        lines.append(r.sample_text or "(empty or error)")
        lines.append("```")
        lines.append("")
    lines.append("> **Memory caveat**: tracemalloc은 Python heap만 추적합니다.")
    lines.append("> pdfplumber/unstructured의 C 확장과 opendataloader-pdf의 JVM 힙은 누락됩니다.")
    lines.append("> opendataloader-pdf 첫 호출은 JVM cold-start 비용 포함 (**상대 비교** 권장).")
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description="3 parser 벤치마크")
    parser.add_argument("pdf_path", type=Path, help="측정할 PDF 경로")
    args = parser.parse_args()

    if not args.pdf_path.exists():
        print(f"파일을 찾을 수 없습니다: {args.pdf_path}", file=sys.stderr)
        return 1

    results = [run_one(name, args.pdf_path) for name in PARSERS_TO_TEST]
    print(render_markdown(results, args.pdf_path.name))
    return 0


if __name__ == "__main__":
    sys.exit(main())