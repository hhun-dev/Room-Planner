import type {
  ChatMessageListOut,
  ChatMessageOut,
  ChatSessionListOut,
  ChatSessionOut,
  LLMProvider,
  StreamEvent,
} from '../types/chat'
import { fetchClient } from './client'
import { postStreaming } from './sse'
import { PAGE_SIZE } from '../utils/constants'

export const chatApi = {
  listSessions: (limit: number = PAGE_SIZE, offset: number = 0): Promise<ChatSessionListOut> =>
    fetchClient<ChatSessionListOut>('/chat/sessions', {
      params: { limit, offset },
    }),

  getMessages: async (sessionId: number): Promise<ChatMessageOut[]> => {
    const res = await fetchClient<ChatMessageListOut>(`/chat/sessions/${sessionId}/messages`)
    return res.items
  },

  createSession: (llm: LLMProvider, title?: string): Promise<ChatSessionOut> =>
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
    postStreaming(`/chat/sessions/${sessionId}/messages/stream`, { content, llm }, { signal }),
}
