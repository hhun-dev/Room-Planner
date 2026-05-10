import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type {
  ChatMessageOut,
  ChatSessionOut,
  CitationOut,
  LLMProvider,
} from '@/types/chat'
import { chatApi } from '@/api/chat'
import { PAGE_SIZE } from '@/utils/constants'
import { useAuthStore } from './auth'
import { useRoomStore } from './room'

export const useChatStore = defineStore('chat', () => {
  const sessions = ref<ChatSessionOut[]>([])
  const sessionsOffset = ref(0)
  const hasMoreSessions = ref(true)
  const isLoadingSessions = ref(false)
  const currentSessionId = ref<number | null>(null)
  const messagesBySession = ref<Record<number, ChatMessageOut[]>>({})
  const streamingText = ref('')
  const isStreaming = ref(false)
  const streamingError = ref<string | null>(null)
  let abortController: AbortController | null = null

  const currentMessages = computed<ChatMessageOut[]>(() => {
    if (currentSessionId.value === null) return []
    return messagesBySession.value[currentSessionId.value] ?? []
  })

  async function loadFirstPage(): Promise<void> {
    isLoadingSessions.value = true
    try {
      const page = await chatApi.listSessions(PAGE_SIZE, 0)
      sessions.value = page.items
      sessionsOffset.value = page.items.length
      hasMoreSessions.value = page.items.length === PAGE_SIZE
    } finally {
      isLoadingSessions.value = false
    }
  }

  async function loadNextPage(): Promise<void> {
    if (!hasMoreSessions.value || isLoadingSessions.value) return
    isLoadingSessions.value = true
    try {
      const page = await chatApi.listSessions(PAGE_SIZE, sessionsOffset.value)
      if (page.items.length === 0) {
        hasMoreSessions.value = false
        return
      }
      sessions.value = [...sessions.value, ...page.items]
      sessionsOffset.value += page.items.length
      hasMoreSessions.value = page.items.length === PAGE_SIZE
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

    // 첫 사용자 질문이면 사이드바에 보일 세션 제목을 그 내용으로 즉시 갱신.
    // 백엔드도 같은 규칙(공백 정규화 + 80자)으로 제목을 저장하므로 새로고침 후에도 동일.
    const isFirstMessage = (messagesBySession.value[sessionId]?.length ?? 0) === 0
    if (isFirstMessage) {
      const title = content.trim().split(/\s+/).join(' ').slice(0, 80) || '새 대화'
      const session = sessions.value.find((s) => s.id === sessionId)
      if (session) session.title = title
    }

    const userMsg: ChatMessageOut = {
      id: Date.now(),
      role: 'user',
      content,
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
      let finalMessageId = 0
      let finalContent = ''
      let finalCitations: CitationOut[] = []
      let finalCreatedAt = new Date().toISOString()
      let finalPromptTokens: number | null = null
      let finalCompletionTokens: number | null = null
      let finalCachedTokens: number | null = null
      for await (const event of generator) {
        if (event.type === 'token') {
          streamingText.value += event.text
        } else if (event.type === 'final') {
          finalMessageId = event.messageId
          // 백엔드가 layout JSON 을 떼어낸 cleaned 본문. raw JSON 노출 방지.
          finalContent = event.content
          finalCitations = event.citations
          finalCreatedAt = event.createdAt
          finalPromptTokens = event.promptTokens
          finalCompletionTokens = event.completionTokens
          finalCachedTokens = event.cachedTokens
          // AI 응답에 가구 배치가 포함되면 3D 오버레이를 자동으로 연다.
          // applyLayout 내부에서 type/anchor/rotation 검증 후 잘못된 항목은 skip.
          if (event.layout && event.layout.items.length > 0) {
            const room = useRoomStore()
            room.applyLayout(event.layout.items)
            room.openOverlay()
          }
        } else if (event.type === 'error') {
          streamingError.value = event.message
          return
        }
      }
      const assistantMsg: ChatMessageOut = {
        id: finalMessageId || Date.now() + 1,
        role: 'assistant',
        // cleaned content 가 있으면 그걸 우선 사용. 없으면 누적된 streamingText fallback.
        content: finalContent || streamingText.value,
        citations: finalCitations,
        created_at: finalCreatedAt,
        prompt_tokens: finalPromptTokens,
        completion_tokens: finalCompletionTokens,
        cached_tokens: finalCachedTokens,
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
    abortController?.abort()
    abortController = null
    sessions.value = []
    sessionsOffset.value = 0
    hasMoreSessions.value = true
    isLoadingSessions.value = false
    currentSessionId.value = null
    messagesBySession.value = {}
    streamingText.value = ''
    isStreaming.value = false
    streamingError.value = null
  }

  return {
    sessions,
    isLoadingSessions,
    hasMoreSessions,
    currentSessionId,
    messagesBySession,
    streamingText,
    isStreaming,
    streamingError,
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
