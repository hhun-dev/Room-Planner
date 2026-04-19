# Room Planner — RAG 기반 인테리어 상담 + 3D 가구 배치

> AI Product Engineer 포트폴리오 프로젝트. 인테리어 문서를 RAG로 색인하고, three.js 3D 평면도에서 가구 배치를 LLM과 상담합니다.

## Live Demo

- **URL**: _M13 배포 후 추가_ (`https://room-planner-XXX.vercel.app`)
- **Demo 계정**: `demo@example.com` / `` (admin 권한 — 문서 업로드 가능)
- **첫 요청 안내**: 백엔드는 Render Free 티어로, 15분 idle 후 콜드스타트 약 30~60초 소요됩니다. 첫 요청 시 화면에 "백엔드 깨우는 중" 배너가 표시됩니다.

## 데모 시나리오 (60초 체험)

1. 위 URL 접속 → demo 계정 로그인
2. **`/chat`** — "침실에 책상은 어디에 두는 게 좋아?" 같은 질문 입력
   - LLM 선택: OpenAI gpt-4o-mini 또는 Gemini 2.0 Flash
   - 응답 안의 `[^1]` 마커를 클릭하면 출처 청크/문서/페이지가 사이드 패널에 표시됨
3. **`/rooms`** — 사전 생성된 예시 방 열기
   - 방 템플릿: 정사각형 / 직사각형 / L자 (10×10 그리드)
   - 가구 툴바에서 chair/desk/bookshelf 선택 후 바닥 클릭 → 배치
   - 카메라 360° 회전, 모바일 터치 지원
4. **(admin only) `/documents`** — PDF/MD/TXT 업로드 → 자동 청킹·임베딩·색인

## Tech Stack

| 영역 | 스택 |
|---|---|
| Frontend | Vue 3 + TypeScript + Vuetify + Pinia + 순수 three.js |
| Backend | FastAPI + SQLAlchemy 2.x async + asyncpg + python-jose + passlib |
| Database | Supabase Postgres + pgvector |
| Embedding | OpenAI `text-embedding-3-small` (1536 dim) |
| LLM | OpenAI `gpt-4o-mini`, Google `gemini-2.0-flash` (UI 선택) |
| Reranker | Cohere `rerank-multilingual-v3.0` (2-stage retrieval) |
| Hosting | Vercel(FE) + Render(BE) + Supabase(DB) — 모두 무료 티어 |

## Repository Layout

```
.
├── frontend/               # Vue 3 SPA (Vercel 배포)
├── backend/                # FastAPI + RAG 파이프라인 (Render 배포)
├── db/                     # SQL 마이그레이션 + 시드
├── docs/                   # 아키텍처 명세, 개발 계획, 다이어그램
├── .github/workflows/      # CI (typecheck/lint/test)
├── CLAUDE.md               # Claude Code 운용 지침
└── README.md
```

## 문서

- **[CLAUDE.md](./CLAUDE.md)** — Claude Code가 참조하는 프로젝트 운용 지침
- **[docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)** — 전체 아키텍처 명세서 (저장소 구조 / 백엔드 / DB / RAG / 프론트엔드 / three.js / 배포)
- **[docs/DEVELOPMENT_PLAN.md](./docs/DEVELOPMENT_PLAN.md)** — M0~M14 단계별 개발 계획서 (학습 포인트 포함)

## 로컬 개발

```bash
# Backend
cd backend
python -m venv .venv && source .venv/Scripts/activate  # Windows: .venv\Scripts\activate
pip install -e .
cp .env.example .env  # 키 채우기
uvicorn app.main:app --reload

# Frontend (별도 터미널)
cd frontend
pnpm install
cp .env.example .env
pnpm dev
```

상세 설치 가이드는 [CLAUDE.md](./CLAUDE.md)의 "Dev Environment Setup" 섹션 참고.

## 면접 어필 포인트

이 프로젝트가 보여주는 엔지니어링 의사결정:

1. **RAG from scratch** — 청커/리트리버/citation 추출기를 LangChain 없이 자작
2. **2-stage retrieval** — pgvector(top-K=20) → Cohere reranker(top-N=5)
3. **Citation-grounded UI** — 모든 LLM 답변이 청크/페이지로 추적 가능
4. **Provider-agnostic LLM 추상화** — `LLMProvider` Protocol, 매 요청마다 swap
5. **2D-grid ↔ 3D-mesh sync** — 2D 배열이 source of truth, three.js는 projection
6. **Postgres = relational + vector** — pgvector로 단일 DB, Pinecone 분리 운영 회피

## License

MIT
