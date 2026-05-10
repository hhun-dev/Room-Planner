"""scenarios.ts 11개 질문 회귀 테스트 스크립트.

로컬 backend(localhost:8000)에 demo 계정으로 로그인, 카테고리별 세션 생성,
SSE 스트리밍 호출 후 final payload 만 수집해서 종합 표 형태로 stdout 출력.

실행: uv run python scripts/test_scenarios.py
"""
from __future__ import annotations

import json
import os
import re
import sys
import time
from typing import Any

import httpx

BASE = os.getenv("DEMO_BASE_URL", "http://localhost:8000")
EMAIL = os.getenv("DEMO_EMAIL")
PASSWORD = os.getenv("DEMO_PASSWORD")

if not EMAIL or not PASSWORD:
    sys.stderr.write("ERROR: DEMO_EMAIL / DEMO_PASSWORD env 변수를 설정하세요.\n")
    sys.exit(1)

CATEGORIES: list[dict[str, Any]] = [
    {
        "key": "1.단건정확도",
        "questions": [
            "KS 규격에 따른 사무용 의자 좌면 높이 최하·최상 기준은?",
            "스매치가 정리한 사무실 책상 배치 유형 4가지는?",
        ],
        "multi_turn": False,
    },
    {
        "key": "2.멀티문서비교",
        "questions": [
            "스매치가 추천하는 일반 사무실 책상 사이즈와 KS 규격이 권장하는 책상 너비·깊이는 어떻게 다른가요?",
            "국내 의자와 수입 의자의 좌면 높이 조절 폭 차이는?",
        ],
        "multi_turn": False,
    },
    {
        "key": "3.3D자동시각화",
        "questions": [
            "10×10 방에 책상 1개, 의자 1개, 책장 1개를 사무 공간으로 배치해줘",
        ],
        "multi_turn": False,
    },
    {
        "key": "4.멀티턴",
        "questions": [
            "사무실 책상 배치 5단계가 뭐야?",
            "그 중 대향형 배치의 장점은?",
        ],
        "multi_turn": True,
    },
    {
        "key": "5.도메인외",
        "questions": [
            "주방 싱크대 표준 높이는 얼마야?",
            "올해 한국 부동산 시세 알려줘",
        ],
        "multi_turn": False,
    },
]


def login(client: httpx.Client) -> str:
    r = client.post(
        f"{BASE}/auth/login",
        json={"email": EMAIL, "password": PASSWORD},
        timeout=10,
    )
    r.raise_for_status()
    return r.json()["access_token"]


def create_session(client: httpx.Client, token: str, title: str) -> int:
    r = client.post(
        f"{BASE}/chat/sessions",
        headers={"Authorization": f"Bearer {token}"},
        json={"llm": "openai", "title": title},
        timeout=10,
    )
    r.raise_for_status()
    return int(r.json()["id"])


def stream_message(
    client: httpx.Client, token: str, session_id: int, content: str
) -> dict[str, Any]:
    """SSE 스트리밍 호출 후 final 이벤트만 반환. token 이벤트는 누적해 본문 길이만 확인."""
    final: dict[str, Any] | None = None
    error: str | None = None
    token_count = 0
    with client.stream(
        "POST",
        f"{BASE}/chat/sessions/{session_id}/messages/stream",
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
            "Accept": "text/event-stream",
        },
        json={"content": content, "llm": "openai"},
        timeout=120,
    ) as resp:
        resp.raise_for_status()
        for raw in resp.iter_lines():
            if not raw or not raw.startswith("data: "):
                continue
            try:
                ev = json.loads(raw[len("data: "):])
            except json.JSONDecodeError:
                continue
            t = ev.get("type")
            if t == "token":
                token_count += 1
            elif t == "final":
                final = ev
            elif t == "error":
                error = ev.get("message")
    return {
        "final": final,
        "error": error,
        "token_chunks": token_count,
    }


_REFUSAL_RE = re.compile(r"제공된 문서에서 답을 찾을 수 없습니다")


def summarize(content: str, max_len: int = 280) -> str:
    flat = re.sub(r"\s+", " ", content).strip()
    if len(flat) <= max_len:
        return flat
    return flat[:max_len] + "…"


def cite_summary(citations: list[dict] | None) -> str:
    if not citations:
        return "(없음)"
    parts = []
    for c in citations:
        title = c.get("document_title") or "?"
        page = c.get("page")
        marker = c.get("marker") or "?"
        parts.append(f"{marker}={title}#p{page}")
    return ", ".join(parts)


def main() -> int:
    out: list[dict[str, Any]] = []
    with httpx.Client() as client:
        print("[1/3] login…", flush=True)
        token = login(client)
        print(f"   token len={len(token)}", flush=True)

        for cat in CATEGORIES:
            print(f"\n[2/3] category={cat['key']}  multi_turn={cat['multi_turn']}", flush=True)
            sid = create_session(client, token, title=cat["key"])
            print(f"   session_id={sid}", flush=True)

            for idx, q in enumerate(cat["questions"], start=1):
                print(f"   Q{idx}: {q}", flush=True)
                t0 = time.time()
                try:
                    res = stream_message(client, token, sid, q)
                except Exception as e:
                    print(f"   ! exception: {e}", flush=True)
                    out.append({
                        "category": cat["key"],
                        "q_idx": idx,
                        "question": q,
                        "session_id": sid,
                        "error": str(e),
                    })
                    continue
                dt = time.time() - t0
                final = res["final"] or {}
                content = final.get("content", "") or ""
                citations = final.get("citations") or []
                layout = final.get("layout")
                refusal = bool(_REFUSAL_RE.search(content))
                out.append({
                    "category": cat["key"],
                    "q_idx": idx,
                    "question": q,
                    "session_id": sid,
                    "elapsed_sec": round(dt, 1),
                    "token_chunks": res["token_chunks"],
                    "content": content,
                    "content_summary": summarize(content),
                    "content_len": len(content),
                    "citations_full": citations,
                    "citations_summary": cite_summary(citations),
                    "layout": layout,
                    "refusal": refusal,
                    "prompt_tokens": final.get("prompt_tokens"),
                    "completion_tokens": final.get("completion_tokens"),
                    "cached_tokens": final.get("cached_tokens"),
                    "error": res["error"],
                })
                print(
                    f"     → len={len(content)} cites={len(citations)} "
                    f"layout={'yes' if layout else 'no'} refusal={refusal} "
                    f"tok=({final.get('prompt_tokens')}/{final.get('completion_tokens')}) "
                    f"{dt:.1f}s",
                    flush=True,
                )

    out_path = "scripts/test_scenarios_result.json"
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=2)
    print(f"\n[3/3] saved → {out_path}", flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
