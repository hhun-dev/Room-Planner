// 백엔드 schemas/chat.py 1:1 미러.

export type LLMProvider = 'openai' | 'gemini'
export type ChatRole = 'user' | 'assistant' | 'system'

export interface CitationOut {
  marker: string
  chunk_id: number | null
  document_title: string | null
  page: number | null
  snippet: string | null
}

export interface ChatSessionOut {
  id: number
  title: string
  llm_provider: LLMProvider
  created_at: string
  updated_at: string
}

export interface ChatSessionListOut {
  items: ChatSessionOut[]
}

export interface ChatMessageOut {
  id: number
  role: ChatRole
  content: string
  citations: CitationOut[]
  created_at: string
  prompt_tokens?: number | null
  completion_tokens?: number | null
  cached_tokens?: number | null
}

export interface ChatMessageListOut {
  items: ChatMessageOut[]
}

export interface ChatSessionIn {
  llm: LLMProvider
  title?: string
}

export interface ChatMessageIn {
  content: string
  llm: LLMProvider
}

// 채팅 메시지 본문을 텍스트와 인용 마커로 잘게 나눈 segment.
// ChatMessageBubble 가 [^N] 패턴을 파싱해 만들어 사용한다.
export interface TextSegment { type: 'text'; html: string }
export interface CitationSegment { type: 'cite'; n: string }
export type Segment = TextSegment | CitationSegment

// AI 응답에 가구 배치 layout 이 포함된 경우의 페이로드.
// items 는 LLM 출력이라 신뢰할 수 없으므로 unknown[] 으로 둔다 — 런타임 검증은 room.applyLayout 에서.
export interface ChatLayoutPayload {
  items: unknown[]
}

// 백엔드 SSE envelope: data: {"type":"token|final|error", ...}\n\n
export type StreamEvent =
  | { type: 'token'; text: string }
  | {
      type: 'final'
      messageId: number
      // 백엔드가 layout JSON 블록을 떼어낸 cleaned 본문. 토큰 스트리밍 중에는 raw 가
      // 보일 수 있으므로 final 수신 시 이 값으로 교체해야 화면이 깔끔해진다.
      content: string
      citations: CitationOut[]
      createdAt: string
      layout: ChatLayoutPayload | null
      promptTokens: number | null
      completionTokens: number | null
      cachedTokens: number | null
    }
  | { type: 'error'; message: string }
