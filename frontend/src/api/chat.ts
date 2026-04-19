import type {
  ChatMessageOut,
  ChatSessionOut,
  LLMProvider,
  StreamEvent,
} from '../types/chat'
import type { Paginated } from '../types/common'
import { fetchClient } from './client'
import { postStreaming } from './sse'
import { PAGE_SIZE } from '../utils/constants'

export const chatApi = {
  listSessions: (cursor: string | null, limit: number = PAGE_SIZE) =>
    fetchClient<Paginated<ChatSessionOut>>('/chat/sessions', {
      params: { cursor, limit },
    }),

  getMessages: (sessionId: number) =>
    fetchClient<ChatMessageOut[]>(`/chat/sessions/${sessionId}/messages`),

  createSession: (llm: LLMProvider, title?: string) =>
    fetchClient<ChatSessionOut>('/chat/sessions', {
      method: 'POST',
      body: { llm, title },
    }),

  sendMessage: (
    sessionId: number,
    content: string,
    llm: LLMProvider,
    signal?: AbortSignal,
  ): AsyncGenerator<StreamEvent, void, void> =>
    postStreaming(`/chat/sessions/${sessionId}/messages`, { content, llm }, { signal }),
}
