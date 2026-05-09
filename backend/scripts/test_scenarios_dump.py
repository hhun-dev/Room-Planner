"""test_scenarios_result.json 을 UTF-8 로 재읽어 시나리오별 핵심 필드만 깔끔히 마크다운 표로 출력.

Bash 콘솔이 mojibake 라 JSON 의 한국어가 깨져 보이는데, 파일 자체는 UTF-8 정상이므로 Python 이
한 번 더 읽어 stdout(encoding=utf-8) 로 다시 내보냄.
"""
from __future__ import annotations

import io
import json
import sys

# Windows 콘솔 codepage 가 cp949 라도 utf-8 로 강제 출력.
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", line_buffering=True)

with open("scripts/test_scenarios_result.json", encoding="utf-8") as f:
    data = json.load(f)

print("# 11개 시나리오 회귀 테스트 결과\n")
for i, row in enumerate(data, 1):
    print(f"## [{i}] {row['category']}  Q{row['q_idx']}")
    print(f"- 질문: {row['question']}")
    print(f"- 길이/토큰: content_len={row['content_len']}  prompt_tok={row['prompt_tokens']}  comp_tok={row['completion_tokens']}  cached={row['cached_tokens']}")
    print(f"- 인용: {row['citations_summary']}")
    print(f"- layout: {'있음' if row['layout'] else '없음'}")
    print(f"- 거절메시지: {row['refusal']}")
    print()
    print("**본문:**")
    print(row["content"])
    print()
    if row["citations_full"]:
        print("**인용 chunk 전문:**")
        for c in row["citations_full"]:
            print(f"  - {c['marker']}  doc={c['document_title']}#p{c['page']}  chunk_id={c['chunk_id']}")
            snip = (c["snippet"] or "")[:600]
            print(f"    snippet: {snip}{'…' if len(c['snippet'] or '') > 600 else ''}")
    print()
    print("---\n")
