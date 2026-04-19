import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type {
  ChatMessageOut,
  ChatSessionOut,
  LLMProvider,
} from '@/types/chat'
import { chatApi } from '@/api/chat'
import { groupByDate, type DateGroup } from '@/utils/date-group'
import { PAGE_SIZE } from '@/utils/constants'
import { useAuthStore } from './auth'

export interface SessionGroup {
  group: DateGroup
  items: ChatSessionOut[]
}

export const useChatStore = defineStore('chat', () => {
  const sessions = ref<ChatSessionOut[]>([])
  const nextCursor = ref<string | null>(null)
  const isLoadingSessions = ref(false)
  const currentSessionId = ref<number | null>(null)
  const messagesBySession = ref<Record<number, ChatMessageOut[]>>({})
  const streamingText = ref('')
  const isStreaming = ref(false)
  const streamingError = ref<string | null>(null)
  let abortController: AbortController | null = null

  const groupedSessions = computed<SessionGroup[]>(() =>
    groupByDate(sessions.value, (s) => s.created_at),
  )

  const hasMoreSessions = computed(() => nextCursor.value !== null)

  const currentMessages = computed<ChatMessageOut[]>(() => {
    if (currentSessionId.value === null) return []
    return messagesBySession.value[currentSessionId.value] ?? []
  })

  async function loadFirstPage(): Promise<void> {
    isLoadingSessions.value = true
    try {
      const page = await chatApi.listSessions(null, PAGE_SIZE)
      sessions.value = page.items
      nextCursor.value = page.nextCursor
    } finally {
      isLoadingSessions.value = false
    }
  }

  async function loadNextPage(): Promise<void> {
    if (!hasMoreSessions.value || isLoadingSessions.value) return
    isLoadingSessions.value = true
    try {
      const page = await chatApi.listSessions(nextCursor.value, PAGE_SIZE)
      sessions.value = [...sessions.value, ...page.items]
      nextCursor.value = page.nextCursor
    } finally {
      isLoadingSessions.value = false
    }
  }

  async function fetchMessages(sessionId: number): Promise<void> {
    if (messagesBySession.value[sessionId]) return
    const msgs = await chatApi.getMessages(sessionId)
    messagesBySession.value[sessionId] = msgs
  }

  async function selectSession(sessionId: number): Promise<void> {
    currentSessionId.value = sessionId
    await fetchMessages(sessionId)
  }

  async function autoSelectLatest(): Promise<void> {
    if (currentSessionId.value !== null) return
    if (sessions.value.length === 0) await loadFirstPage()
    const first = sessions.value[0]
    if (first) await selectSession(first.id)
  }

  async function createSession(llm: LLMProvider, title?: string): Promise<ChatSessionOut> {
    const session = await chatApi.createSession(llm, title)
    sessions.value.unshift(session)
    messagesBySession.value[session.id] = []
    return session
  }

  async function sendMessage(content: string, llm: LLMProvider): Promise<void> {
    let sessionId = currentSessionId.value
    if (sessionId === null) {
      const created = await createSession(llm)
      sessionId = created.id
      currentSessionId.value = sessionId
    }

    const userMsg: ChatMessageOut = {
      id: Date.now(),
      session_id: sessionId,
      role: 'user',
      content,
      llm: null,
      citations: [],
      created_at: new Date().toISOString(),
    }
    if (!messagesBySession.value[sessionId]) messagesBySession.value[sessionId] = []
    messagesBySession.value[sessionId].push(userMsg)

    streamingText.value = ''
    streamingError.value = null
    isStreaming.value = true
    abortController = new AbortController()

    try {
      const generator = chatApi.sendMessage(sessionId, content, llm, abortController.signal)
      let citations: ChatMessageOut['citations'] = []
      let messageId = 0
      for await (const event of generator) {
        if (event.type === 'token') {
          streamingText.value += event.text
        } else if (event.type === 'citations') {
          citations = event.citations
        } else if (event.type === 'done') {
          messageId = event.messageId
        } else if (event.type === 'error') {
          streamingError.value = event.error.message
          return
        }
      }
      const assistantMsg: ChatMessageOut = {
        id: messageId || Date.now() + 1,
        session_id: sessionId,
        role: 'assistant',
        content: streamingText.value,
        llm,
        citations,
        created_at: new Date().toISOString(),
      }
      if (!messagesBySession.value[sessionId]) messagesBySession.value[sessionId] = []
      messagesBySession.value[sessionId].push(assistantMsg)
      useAuthStore().incrementCallCount()
    } finally {
      isStreaming.value = false
      streamingText.value = ''
      abortController = null
    }
  }

  function abortStreaming(): void {
    abortController?.abort()
  }

  function startNewChatDraft(): void {
    currentSessionId.value = null
  }

  function reset(): void {
    sessions.value = []
    nextCursor.value = null
    currentSessionId.value = null
    messagesBySession.value = {}
    streamingText.value = ''
    isStreaming.value = false
    streamingError.value = null
  }

  return {
    sessions,
    nextCursor,
    isLoadingSessions,
    currentSessionId,
    messagesBySession,
    streamingText,
    isStreaming,
    streamingError,
    groupedSessions,
    hasMoreSessions,
    currentMessages,
    loadFirstPage,
    loadNextPage,
    fetchMessages,
    selectSession,
    autoSelectLatest,
    createSession,
    sendMessage,
    abortStreaming,
    startNewChatDraft,
    reset,
  }
})
