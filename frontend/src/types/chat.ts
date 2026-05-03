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

// 백엔드 SSE envelope: data: {"type":"token|final|error", ...}\n\n
export type StreamEvent =
  | { type: 'token'; text: string }
  | { type: 'final'; messageId: number; citations: CitationOut[]; createdAt: string }
  | { type: 'error'; message: string }
