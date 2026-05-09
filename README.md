# Room-Planner (MVP)

> 가구 배치 RAG 챗봇. PDF 문서를 기반으로 3D 룸 배치를 그려주는 풀스택 사이드 프로젝트.

라이브러리·패턴 학습용 skeleton 컨셉의 MVP 프로젝트

## 데모

![room-planner](./screenshots/room_planner_demo.png)

---

## 스택

| 영역 | 기술 | 선택 이유 |
| --- | --- | --- |
| **Frontend** | Vue 3 / Vite / TS(strict) / Pinia / Vuetify 3 / Three.js | 주력 스택, Three.js는 claude code 사용|
| **Backend** | FastAPI · SQLAlchemy(async) · asyncpg · pgvector | AI 생태계 대표 스택. 벡터 및 일반 DB 통합 관리를 위해 PostgreSQL 단일 운영 |
| **Parser** | `opendataloader-pdf` | GitHub 트렌딩·벤치마크 1위. OCR·표·이미지 인식률이 안정적이라 범용 PDF 처리에 가장 적합. |
| **Tokenizer** | `tiktoken cl100k_base` | OpenAI 임베딩과 동일 인코더 — 청크 토큰 수 = 임베딩 입력 토큰 수 |
| **Embedding** | OpenAI `text-embedding-3-small` (1536 dim) | 비용 효율화, 공급사 통일 |
| **Reranker** | Cohere `rerank-multilingual-v3.0` | TO-DO |
| **LLM** | OpenAI `gpt-4o-mini` | 비용 효율화, 공급사 통일 |

---

## 파이프라인

```
업로드 → 파싱 → 청킹 → 임베딩 → 벡터 검색(top-30) → 리랭킹(top-20) → LLM(SSE) → 인용 추출 → 3D 렌더(Option)
```

> 운영 권장값(`.env`): `RETRIEVAL_TOP_K=30`, `RERANK_TOP_N=20`. 시나리오 검증으로 확정.

### 1. 파싱
PDF는 `opendataloader-pdf` 단독 사용. `.md` / `.txt`는 별도 파서.
- **이유:** GitHub 트렌딩·벤치마크 1위, OCR·표·이미지 인식률 안정. 다중 파서 비교 운영보다 단일 범용 파서가 유지보수 효율이 높다고 판단.

### 2. 청킹
`tiktoken cl100k_base` 800 토큰 / 120 오버랩, recursive 구분자(`\n\n` → `\n` → `. ` → ` `)로 의미 경계 우선 분할(문단→문장→어절) 후 인접 청크 끝부분 오버랩.
- **이유:** LLM 컨텍스트 한도와 정합. `cl100k_base`가 임베딩 인코더와 동일해 청크 토큰 수가 그대로 임베딩 입력 토큰 수.

### 3. 임베딩
`AsyncOpenAI`로 청크 배치 임베딩. 호출당 토큰·비용 로깅.

### 4. 벡터 검색
PostgreSQL + pgvector, 코사인 거리로 top-30.
- **이유:** 별도 vector DB 없이 PostgreSQL 단일 운영 — 트랜잭션·관계 쿼리도 한 곳에서.
- **TODO:** 하이브리드 검색(BM25 + dense, RRF 병합) 미구현 — 현재 dense only.

### 5. 리랭킹 (TODO)
top-30 → Cohere `rerank-multilingual-v3.0`로 top-20 재정렬하는 2-stage 구조. **현재 API 미연동.**

### 6. LLM (SSE 스트리밍)
시스템 프롬프트는 `.env` 외부화, `{context}` placeholder를 retrieved chunks(`[Context N]` 헤더)로 치환. OpenAI 자동 prompt cache의 `cached_tokens`를 응답 메타에 노출해 처리율 가시화.
- **이유 (placeholder + 명시적 거절):** 컨텍스트가 비면 답을 만들지 말라고 강제 — hallucination 1차 방어선.
- **이유 (`[Context N]` 헤더):** 인용 추출(#7의 `[^N]` 마커 매핑)과 짝을 이루는 구조 — LLM이 어느 청크를 인용했는지 알 수 있게.

### 7. 인용 추출
LLM 본문의 `[^N]` 마커를 정규식으로 파싱해 컨텍스트 N번째 청크에 매핑.
- **이유 (`[^N]`):** Markdown footnote 호환 — 본문 가독성 유지하면서 마커만 추출.
- **이유 (방어):** N이 컨텍스트 범위 밖이면 경고 로그 후 무시 — 환각 마커가 잘못된 청크에 연결되지 않도록.

### 8. 3D 렌더
Claude Code로 구현, 응답 본문에서 `{"items": [...]}` JSON 추출. 본문에선 제거 후 cleaned 텍스트만 노출. JSON은 Three.js 씬으로 즉시 오버레이.

---

## 아키텍처 포인트

- **레이어 분리** — `routers / services / repositories / rag / models / schemas`. service만 트랜잭션 경계, router는 호출만.
- **도메인 예외 ↔ HTTP 분리** — service는 FastAPI에 비종속. 도메인 예외 → router/글로벌 핸들러에서 HTTP 매핑.
- **타입 1:1 미러링** — Pydantic 스키마 ↔ FE TS 타입. FE `any` 0건, SSE 이벤트는 discriminated union.
- **외부 의존성 방어** — 외부 API 한 곳이 죽어도 채팅 자체는 동작.
- **운영 분리** — 색인은 로컬에서 사전 수행, 운영 환경(Render)은 검색·LLM 호출만 → JVM/OCR 무거운 의존성 격리.

---

## 작업 방식

Claude Code를 페어 프로그래머로 활용. 아키텍처 의사결정·라이브러리 선택·코드 규칙(`claude.local.md`)·트레이드오프는 직접 정리하고, 그 위에서 코드 작성·리팩터링을 함께 진행.

- **Three.js 3D 렌더 — Claude Code 단독 생성** — 3D 그래픽은 학습 우선순위가 아니라 코드 자체는 위임. 다만 **인터페이스**(응답 JSON 스키마 `{"items": [...]}`, 본문에서 raw JSON 제거하고 cleaned 텍스트만 노출하는 처리 흐름, 코드펜스/raw 두 패턴 fallback)는 직접 정해 줬다.
- **코드 규칙 8개를 `claude.local.md`로 명시** — service에서 `HTTPException` 금지, async 함수 안 blocking I/O 금지, FE 단일 책임/타입 안정성, fire-and-forget 지양 등. 페어 작업 중 일관된 가드.

---

## 서버 실행

### 사전 준비
- Python 3.12 / Node 20+ / **Java 11+** (`opendataloader-pdf` 의존, Adoptium Temurin 21 권장)
- PostgreSQL + pgvector (Supabase 권장)
- 환경변수: `backend/.env.example` / `frontend/.env.example` 참고하여 `.env` 작성. 최소 `DATABASE_URL`, `OPENAI_API_KEY`, `SYSTEM_PROMPT` 필요.

### Backend
```bash
cd backend
python -m venv .venv
source .venv/bin/activate    # Windows: .venv\Scripts\activate
pip install -e .
make dev    # uvicorn app.main:app --reload --port 8000
```

### Frontend
```bash
cd frontend
pnpm install        # 또는 npm install
pnpm dev            # http://localhost:5173
```

---

## Roadmap

**작성해 둔 코드 활성화**
- **Cohere Rerank 실연동** — 호출/fallback 경로는 작성, 키 미연동.
- **Gemini Provider 활성화** — 백엔드 구현 완료, 프론트 닫힘. 모델 비교 학습용으로 다시 열 예정.
- **PDF 파서 비교 → 단일화** — `pypdf` / `pdfplumber` / `unstructured`를 정확도·표 처리·속도로 측정 후 정리.

**핵심 기능 보강**
- **하이브리드 검색** — BM25 + dense / RRF 병합. 현재 dense only.
- **Query rewriting / HyDE** — multi-turn·모호한 질의에서 retrieval 품질 향상 시도.
- **캐시 레이어** — 임베딩·리랭킹·LLM 응답에 Redis 캐시.

**검증·운영**
- **통합 테스트** — testcontainers 기반 BE 통합 테스트(현재는 청커/파서/citation 단위 테스트만). FE는 vitest + zod (SSE 런타임 검증).
- **구조화 로깅** — JSON 포맷 + request_id 전파.
- **RAG 자동 평가 도입**
