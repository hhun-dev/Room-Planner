import type {
  ChatMessageOut,
  ChatRole,
  ChatSessionOut,
  CitationOut,
  LLMProvider,
} from '../chat'

function daysAgoISO(daysAgo: number, hour = 9, minute = 0): string {
  const d = new Date()
  d.setDate(d.getDate() - daysAgo)
  d.setHours(hour, minute, 0, 0)
  return d.toISOString()
}

const TOPIC_TITLES = [
  '거실 소파 선택 상담',
  '침실 조명 색온도',
  '서재 책장 배치',
  '식탁 6인용 공간 확보',
  '원목 vs MDF 비교',
  '북유럽 스타일 포인트',
  '아이방 수납 가구',
  '욕실 타일 유지보수',
  '주방 아일랜드 동선',
  '드레스룸 행거 높이',
  '현관 수납 최적화',
  '베란다 파티션 아이디어',
  'L자 방 가구 배치',
  '원룸 공간 활용',
  '책상 높이 조정',
  '반려동물 친화 소재',
  '컬러 조합 추천',
  '북유럽 러그 매칭',
  '빈티지 조명 선택',
  '수납 침대 추천',
  '코너 소파 배치',
  '다이닝룸 배치',
  '서랍장 높이 가이드',
  '침실 포인트 벽',
  '아이방 이층침대',
]

const USER_PROMPTS = [
  '이 가구 배치에 적합한 책상 크기를 추천해줘.',
  '북유럽 스타일 원목 책장 뭐가 좋아?',
  '아이방 수납을 늘리려면 어떻게 해야 할까?',
  '소파 가죽 vs 천, 반려동물 있을 때는 어떤 게 낫니?',
  '베란다에 화분을 효율적으로 배치하는 팁 알려줘.',
  '원룸에 책상과 침대를 동시에 놓으려면?',
  '식탁 6인용인데 공간이 좁아. 대안이 있을까?',
  'L자 방에 어떤 가구를 어디에 두는 게 좋아?',
  '침실 조명은 어떤 색온도가 좋아?',
  '책장 높이는 어느 정도가 적당해?',
]

const ASSISTANT_ANSWERS = [
  '책상 높이는 사용자 신장의 약 0.43배가 적정합니다[^1]. 일반적으로 72~75cm 범위에서 조정하세요[^2].',
  '북유럽 스타일은 화이트 오크나 자작나무 같은 밝은 톤이 대표적입니다[^1]. 높이 낮은 로우 책장이 공간감을 살려줍니다.',
  '수직 공간을 활용한 벽장형 수납과 침대 하부 서랍을 병행하는 구성이 효율적입니다[^1].',
  '반려동물이 있다면 합성 피혁이나 울벨루어 같은 발톱에 강한 소재를 권장합니다[^1][^2].',
  '남향 베란다라면 2시간 이상 햇빛을 받는 위치에 배치하고, 통풍을 고려한 간격을 확보하세요[^1].',
  '책상과 침대를 벽 반대편에 배치하여 시선을 분리하고, 콤팩트 L형 책상을 추천합니다[^1].',
  '폭 1.6m 이하의 6인 원목 식탁도 존재합니다. 벤치를 활용하면 의자 여유 공간을 줄일 수 있어요[^1].',
  'L자 방은 안쪽 코너에 책장을 배치하고, 긴 벽에 책상과 침대를 나란히 두는 방식이 효율적입니다[^1].',
  '침실은 2700~3000K 따뜻한 색온도를 기본으로, 포인트 조명은 4000K 자연광으로 레이어링하세요[^1].',
  '서재 기준 180~210cm가 표준입니다. 천장 반사광 고려 시 2.1m 이상이면 답답해 보일 수 있습니다[^1].',
]

const CITATION_DOCS = [
  { title: '2026 인테리어 트렌드 가이드', snippet: '책상 높이는 사용자 신장의 약 0.43배가 적정하며…' },
  { title: '소형 공간 가구 배치 매뉴얼', snippet: '원룸은 수직 수납과 하부 공간 활용이 관건이며…' },
  { title: '가구 소재별 반려동물 친화도', snippet: '울벨루어와 합성 피혁은 발톱 저항성이 높고…' },
  { title: '북유럽 인테리어 스타일 레퍼런스', snippet: '밝은 톤의 원목과 포근한 패브릭을 기본으로…' },
]

function makeCitations(sessionId: number, msgIdx: number): CitationOut[] {
  const count = ((sessionId + msgIdx) % 2) + 1
  const out: CitationOut[] = []
  for (let i = 0; i < count; i++) {
    const doc = CITATION_DOCS[(sessionId + msgIdx + i) % CITATION_DOCS.length]
    out.push({
      marker: `[^${i + 1}]`,
      chunk_id: 1000 + sessionId * 10 + msgIdx + i,
      document_title: doc.title,
      page: ((sessionId + msgIdx + i) % 30) + 1,
      snippet: doc.snippet,
    })
  }
  return out
}

function makeMessages(
  sessionId: number,
  count: number,
  daysAgo: number,
  llm: LLMProvider,
): ChatMessageOut[] {
  const msgs: ChatMessageOut[] = []
  for (let i = 0; i < count; i++) {
    const role: ChatRole = i % 2 === 0 ? 'user' : 'assistant'
    const content = role === 'user'
      ? USER_PROMPTS[(sessionId + i) % USER_PROMPTS.length]
      : ASSISTANT_ANSWERS[(sessionId + i) % ASSISTANT_ANSWERS.length]
    const citations = role === 'assistant' && i >= 1 && i % 3 !== 0
      ? makeCitations(sessionId, i)
      : []
    msgs.push({
      id: sessionId * 100 + i,
      session_id: sessionId,
      role,
      content,
      llm: role === 'assistant' ? llm : null,
      citations,
      created_at: daysAgoISO(daysAgo, 9 + Math.floor(i / 4), (i * 7) % 60),
    })
  }
  return msgs
}

function makeSession(
  id: number,
  titleIdx: number,
  daysAgo: number,
  msgCount: number,
  llm: LLMProvider,
): ChatSessionOut {
  const base = TOPIC_TITLES[titleIdx % TOPIC_TITLES.length]
  const suffix = titleIdx >= TOPIC_TITLES.length
    ? ` #${Math.floor(titleIdx / TOPIC_TITLES.length) + 1}`
    : ''
  const preview = USER_PROMPTS[(id + msgCount) % USER_PROMPTS.length]
  return {
    id,
    user_id: 1,
    title: `${base}${suffix}`,
    llm,
    created_at: daysAgoISO(daysAgo, 9, 0),
    updated_at: daysAgoISO(daysAgo, 9 + Math.floor((msgCount - 1) / 4), 0),
    message_count: msgCount,
    last_message_preview: preview.length > 80 ? `${preview.slice(0, 80)}…` : preview,
  }
}

interface SessionSpec {
  id: number
  titleIdx: number
  daysAgo: number
  msgCount: number
  llm: LLMProvider
}

function buildSpecs(): SessionSpec[] {
  const specs: SessionSpec[] = []
  let idCounter = 1000
  // 오늘 5
  for (let i = 0; i < 5; i++) specs.push({ id: idCounter++, titleIdx: i, daysAgo: 0, msgCount: 5 + (i % 6), llm: i % 2 === 0 ? 'openai' : 'gemini' })
  // 어제 4
  for (let i = 0; i < 4; i++) specs.push({ id: idCounter++, titleIdx: 5 + i, daysAgo: 1, msgCount: 6 + (i % 5), llm: 'openai' })
  // 이번 주 8 (2~6일 전)
  for (let i = 0; i < 8; i++) specs.push({ id: idCounter++, titleIdx: 9 + i, daysAgo: 2 + (i % 5), msgCount: 5 + (i % 8), llm: i % 3 === 0 ? 'gemini' : 'openai' })
  // 지난 주 6 (7~13일 전)
  for (let i = 0; i < 6; i++) specs.push({ id: idCounter++, titleIdx: 17 + i, daysAgo: 7 + (i % 7), msgCount: 7 + (i % 6), llm: 'openai' })
  // 3~12주 전 57개 (21~134일)
  for (let i = 0; i < 57; i++) specs.push({ id: idCounter++, titleIdx: 23 + i, daysAgo: 21 + i * 2, msgCount: 5 + ((i * 3) % 10), llm: i % 4 === 0 ? 'gemini' : 'openai' })
  specs.sort((a, b) => a.daysAgo - b.daysAgo)
  return specs
}

const SPECS = buildSpecs()

export const mockSessions: ChatSessionOut[] = SPECS.map((s) =>
  makeSession(s.id, s.titleIdx, s.daysAgo, s.msgCount, s.llm),
)

export const mockMessagesBySession: Record<number, ChatMessageOut[]> = {}
for (const s of SPECS) {
  mockMessagesBySession[s.id] = makeMessages(s.id, s.msgCount, s.daysAgo, s.llm)
}

// SSE mock용 — 생성된 가짜 assistant 응답 (citations 포함).
export const mockStreamedAnswer =
  '질문해주신 배치에 대해 말씀드리면, 사용자의 활동 동선을 먼저 확인하는 것이 중요합니다[^1]. '
  + '특히 L자 방의 경우 안쪽 코너에 책장을 두고, 긴 벽을 따라 책상과 침대를 배치하면 '
  + '동선이 겹치지 않고 시각적으로도 분리됩니다[^2]. 마지막으로 조명을 레이어링하면 공간감이 크게 달라집니다.'

export const mockStreamedCitations: CitationOut[] = [
  {
    marker: '[^1]',
    chunk_id: 1201,
    document_title: '소형 공간 가구 배치 매뉴얼',
    page: 14,
    snippet: '원룸 및 L자 공간의 동선 분리는 가구 배치의 핵심 원칙이며…',
  },
  {
    marker: '[^2]',
    chunk_id: 1305,
    document_title: '북유럽 인테리어 스타일 레퍼런스',
    page: 22,
    snippet: '긴 벽을 따라 가구를 배열하면 공간이 길어 보이는 착시 효과를…',
  },
]
