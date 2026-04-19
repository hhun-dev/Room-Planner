import { defineStore } from 'pinia'
import { ref } from 'vue'
import type {
  FeedbackOut,
  FeedbackVerdict,
  RagQualityOnlineOut,
} from '@/types/evaluation'
import { evaluationApi } from '@/api/evaluation'

export const useEvaluationStore = defineStore('evaluation', () => {
  const feedbacks = ref<FeedbackOut[]>([])
  const ragQuality = ref<RagQualityOnlineOut[]>([])
  const isLoadingFeedbacks = ref(false)
  const isLoadingRagQuality = ref(false)

  async function fetchFeedbacks(): Promise<void> {
    isLoadingFeedbacks.value = true
    try {
      const res = await evaluationApi.listFeedbacks()
      feedbacks.value = res.items
    } finally {
      isLoadingFeedbacks.value = false
    }
  }

  async function fetchRagQuality(): Promise<void> {
    isLoadingRagQuality.value = true
    try {
      const res = await evaluationApi.listRagQuality()
      ragQuality.value = res.items
    } finally {
      isLoadingRagQuality.value = false
    }
  }

  async function submitFeedback(messageId: number, verdict: FeedbackVerdict, note?: string): Promise<FeedbackOut> {
    const created = await evaluationApi.submitFeedback(messageId, { verdict, note })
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
