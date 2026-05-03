import { defineStore } from 'pinia'
import { ref } from 'vue'
import type {
  FeedbackOut,
  FeedbackVerdict,
  RagQualityOnlineOut,
} from '@/types/evaluation'
import { mockFeedbacks, mockRagQuality } from '@/types/mock/evaluation'
import { useAuthStore } from './auth'

// 백엔드 미구현 — 항상 mock 데이터 사용.
export const useEvaluationStore = defineStore('evaluation', () => {
  const feedbacks = ref<FeedbackOut[]>([])
  const ragQuality = ref<RagQualityOnlineOut[]>([])
  const isLoadingFeedbacks = ref(false)
  const isLoadingRagQuality = ref(false)

  async function fetchFeedbacks(): Promise<void> {
    isLoadingFeedbacks.value = true
    try {
      feedbacks.value = mockFeedbacks
    } finally {
      isLoadingFeedbacks.value = false
    }
  }

  async function fetchRagQuality(): Promise<void> {
    isLoadingRagQuality.value = true
    try {
      ragQuality.value = mockRagQuality
    } finally {
      isLoadingRagQuality.value = false
    }
  }

  async function submitFeedback(messageId: number, verdict: FeedbackVerdict, note?: string): Promise<FeedbackOut> {
    const created: FeedbackOut = {
      id: 90_000 + Math.floor(Date.now() % 10_000),
      message_id: messageId,
      session_id: 0,
      verdict,
      note: note ?? null,
      created_at: new Date().toISOString(),
      user_email: useAuthStore().user?.email ?? 'demo@example.com',
    }
    feedbacks.value = [created, ...feedbacks.value]
    return created
  }

  return {
    feedbacks,
    ragQuality,
    isLoadingFeedbacks,
    isLoadingRagQuality,
    fetchFeedbacks,
    fetchRagQuality,
    submitFeedback,
  }
})
