# 코딩 규칙

## 1. Fire and Forget 지양
비동기 작업의 결과(성공/실패)를 무시하는 패턴을 피한다.

- `Promise`를 만들고 `await`/`then`/`catch` 없이 버리지 않는다.
- 의도적으로 백그라운드 실행해야 한다면 에러 핸들링과 로깅을 명시적으로 붙이고, 그 의도를 코멘트로 남긴다.
- 실패가 사용자에게 보이지 않는 경로(저장 실패, 전송 실패 등)일수록 더욱 엄격하게 처리한다.

```ts
// 나쁨
saveDocument(doc); // 실패해도 모름

// 좋음
await saveDocument(doc);

// 의도적 백그라운드일 때
void saveDocument(doc).catch((err) => logger.error('save failed', err));
```

## 2. Early Return 패턴 선호
중첩된 `if/else` 대신 가드절(guard clause)로 조기 종료한다.

- 예외 케이스·실패 케이스를 함수 상단에서 먼저 걸러낸다.
- 정상 흐름(happy path)은 함수 바닥의 들여쓰기 가장 얕은 위치에 둔다.
- `else` 체인이 깊어지면 early return으로 평탄화한다.

```ts
// 나쁨
function process(user) {
  if (user) {
    if (user.isActive) {
      if (user.hasPermission) {
        // 본 로직
      }
    }
  }
}

// 좋음
function process(user) {
  if (!user) return;
  if (!user.isActive) return;
  if (!user.hasPermission) return;
  // 본 로직
}
```

## 3. 프론트엔드: 단일 컴포넌트 책임 준수
컴포넌트는 한 가지 일만 한다. 부모는 조립·조율(orchestration)에 집중한다.

- 자식 컴포넌트: 자신이 그리는 UI와 자신의 로컬 상태만 책임진다.
- 부모 컴포넌트: 자식들 간의 데이터 흐름·이벤트 연결·라우팅·전역 상태 동기화를 담당한다.
- 한 컴포넌트가 "데이터 페칭 + 상태 관리 + 복잡한 UI + 비즈니스 로직"을 모두 들고 있으면 분리한다.
- 재사용 가능한 로직은 `composables/`로 추출한다 (예: `useDocumentStats.ts`).
- props로 데이터를 내려주고, emit으로 이벤트를 올린다. 자식이 부모 상태를 직접 수정하지 않는다.

체크리스트:
- 이 컴포넌트의 책임을 한 문장으로 설명할 수 있는가?
- 템플릿이 화면에 꽉 차도록 길어졌다면 분리 후보다.
- 같은 데이터 변환 로직이 여러 컴포넌트에 반복되면 composable로 뽑는다.

## 4. 타입 안정성 확보
열린 타입(`any`, 암묵적 `any`, 과도한 `as`)을 지양한다.

- `any` 사용 금지. 정말 모르겠으면 `unknown`을 쓰고 좁혀서 사용한다.
- 외부 응답(API, 라이브러리 결과)은 진입 시점에 타입을 명시하거나 zod 등으로 검증한다.
- `as` 단언은 최후의 수단. 가능하면 타입 가드(`is` predicate)로 좁힌다.
- 함수 시그니처(인자/반환)에 타입을 명시한다. 추론에만 의존하지 않는다.
- 유니온/판별 유니온(discriminated union)을 적극 활용해 분기마다 타입이 좁혀지도록 설계한다.
- `// @ts-ignore`, `// @ts-expect-error`는 사유 코멘트와 함께만 허용.

```ts
// 나쁨
function handle(data: any) {
  return data.user.name;
}

// 좋음
function handle(data: unknown) {
  if (!isUserResponse(data)) throw new Error('invalid response');
  return data.user.name;
}

function isUserResponse(x: unknown): x is { user: { name: string } } {
  return typeof x === 'object' && x !== null
    && 'user' in x
    && typeof (x as any).user?.name === 'string';
}
```

## 5. 백엔드: 도메인 예외 ↔ HTTPException 분리
service 레이어는 FastAPI에 종속되지 않는다.

- service에서 `raise HTTPException(...)` 금지. `DocumentNotFoundError`, `PermissionDeniedError` 같은 도메인 예외만 raise한다.
- HTTP status로의 매핑은 router 레이어 또는 글로벌 exception handler에서만 수행한다.
- 이유: service가 FastAPI에 묶이면 단위 테스트가 HTTP 컨텍스트를 요구하게 되고, 다른 진입점(스크립트, 워커)에서 재사용 불가.

```python
# 나쁨 — service가 HTTPException을 들고 있음
async def get_document(doc_id: UUID, session: AsyncSession) -> Document:
    doc = await doc_repo.find_by_id(session, doc_id)
    if doc is None:
        raise HTTPException(404, "document not found")
    return doc

# 좋음 — 도메인 예외 + router에서 매핑
class DocumentNotFoundError(Exception): ...

async def get_document(doc_id: UUID, session: AsyncSession) -> Document:
    doc = await doc_repo.find_by_id(session, doc_id)
    if doc is None:
        raise DocumentNotFoundError(doc_id)
    return doc

# routers/document.py
@router.get("/{doc_id}")
async def read_document(doc_id: UUID, session: AsyncSession = Depends(get_session)):
    try:
        return await document_service.get_document(doc_id, session)
    except DocumentNotFoundError:
        raise HTTPException(404, "document not found")
# 또는 main.py에 글로벌 핸들러 등록
```

## 6. 백엔드: DB 트랜잭션 경계는 service, 세션은 Depends 주입
async session lifecycle을 router에서 관리하지 않는다.

- session 생성/close는 의존성(`Depends(get_session)`)이 담당한다.
- `commit()` / `rollback()`은 비즈니스 단위가 끝나는 service 함수 안에서 호출한다. router는 호출하지 않는다.
- repository는 `session.add()`, `session.execute()`만 호출하고 commit하지 않는다 (한 트랜잭션에 여러 repo 호출이 묶일 수 있도록).
- 이유: async에서 세션 leak·중복 commit·부분 commit이 가장 흔한 사고. 트랜잭션 경계가 한 곳에 모여야 원자성 보장.

```python
# deps.py
async def get_session() -> AsyncIterator[AsyncSession]:
    async with AsyncSessionLocal() as session:
        try:
            yield session
        except Exception:
            await session.rollback()
            raise

# services/chat_service.py — 트랜잭션은 여기서 닫는다
async def post_message(session: AsyncSession, ...) -> ChatMessageOut:
    msg = await chat_repo.create_message(session, ...)
    await chat_repo.bulk_create_citations(session, ...)
    await session.commit()  # 한 단위로 묶어서 한 번만
    return ChatMessageOut.model_validate(msg)

# routers/chat.py — commit 호출 없음
@router.post("/sessions/{sid}/messages")
async def post_message(sid: UUID, body: ChatMessageIn,
                       session: AsyncSession = Depends(get_session)):
    return await chat_service.post_message(session, sid, body)
```

## 7. 백엔드: N+1 방지, eager loading 명시
async SQLAlchemy에서 lazy load는 런타임에 터진다 (`MissingGreenlet`).

- 관계 필드를 따라가야 한다면 쿼리 시점에 `selectinload` / `joinedload` 또는 명시적 JOIN으로 미리 로드한다.
- 응답 직렬화 단계에서 관계가 처음 접근되는 경우는 거의 항상 N+1 또는 에러.
- 단일 부모 → 다수 자식: `selectinload` (별도 쿼리 1번, IN 절). 단일 부모 → 단일 자식: `joinedload` (JOIN 1번).
- 이미 적용된 사례: citation 조회에서 `chunks JOIN documents`로 한 번에 끌어옴.

```python
# 나쁨 — for 루프에서 N+1, async면 즉시 MissingGreenlet 에러
sessions = (await session.execute(select(ChatSession))).scalars().all()
for s in sessions:
    print(s.messages)  # 세션마다 추가 쿼리

# 좋음
stmt = select(ChatSession).options(selectinload(ChatSession.messages))
sessions = (await session.execute(stmt)).scalars().all()
for s in sessions:
    print(s.messages)  # 추가 쿼리 없음
```

## 8. 백엔드: 비동기 일관성, blocking I/O 금지
async 함수 안에서 blocking 호출은 이벤트 루프 전체를 멈춘다.

- `requests`, `time.sleep`, 동기 파일 I/O, 동기 DB 드라이버 호출 금지. 각각 `httpx.AsyncClient`, `asyncio.sleep`, `aiofiles`, asyncpg/async SQLAlchemy로 대체.
- CPU 무거운 작업(파싱, 임베딩 전처리)이나 동기 라이브러리만 있는 경우는 `fastapi.concurrency.run_in_threadpool`(또는 `asyncio.to_thread`)로 격리한다.
- 이유: 한 요청이 이벤트 루프를 막으면 asyncpg pool로 들어오는 다른 모든 요청이 동시에 정지. 단일 인스턴스에서 처리량이 1로 떨어짐.

```python
# 나쁨 — async 함수 안의 blocking 호출
async def fetch_remote(url: str) -> bytes:
    return requests.get(url).content  # 이벤트 루프 정지

async def parse_pdf(path: str) -> str:
    return pypdf_extract(path)  # CPU bound, 루프 점유

# 좋음
async def fetch_remote(url: str) -> bytes:
    async with httpx.AsyncClient() as client:
        resp = await client.get(url)
        return resp.content

async def parse_pdf(path: str) -> str:
    return await run_in_threadpool(pypdf_extract, path)
```
