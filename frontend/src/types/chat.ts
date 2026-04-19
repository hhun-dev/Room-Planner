// 백엔드 schemas/chat.py 미러 + SSE StreamEvent.

import type { ApiError } from './common'

export type LLMProvider = 'openai' | 'gemini'
export type ChatRole = 'user' | 'assistant' | 'system'

export interface CitationOut {
  marker: string                 // "[^1]", "[^2]"
  chunk_id: number | null
  document_title: string | null
  page: number | null
  snippet: string | null
}

export interface ChatMessageIn {
  content: string
  llm: LLMProvider
}

export interface ChatMessageOut {
  id: number
  session_id: number
  role: ChatRole
  content: string
  llm: LLMProvider | null
  citations: CitationOut[]
  created_at: string
}

export interface ChatSessionOut {
  id: number
  user_id: number
  title: string
  llm: LLMProvider
  created_at: string
  updated_at: string | null
  message_count: number
  last_message_preview: string | null
}

export interface ChatSessionIn {
  llm: LLMProvider
  title?: string
}

export type StreamEvent =
  | { type: 'token'; text: string }
  | { type: 'citations'; citations: CitationOut[] }
  | { type: 'done'; messageId: number }
  | { type: 'error'; error: ApiError }
