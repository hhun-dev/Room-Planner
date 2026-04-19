import type { FeedbackIn, FeedbackOut, RagQualityOnlineOut } from '../types/evaluation'
import { fetchClient } from './client'

interface ItemsEnvelope<T> {
  items: T[]
}

export const evaluationApi = {
  listFeedbacks: () => fetchClient<ItemsEnvelope<FeedbackOut>>('/evaluation/feedbacks'),

  submitFeedback: (messageId: number, payload: FeedbackIn) =>
    fetchClient<FeedbackOut>(`/chat/messages/${messageId}/feedback`, {
      method: 'POST',
      body: payload,
    }),

  listRagQuality: () => fetchClient<ItemsEnvelope<RagQualityOnlineOut>>('/evaluation/rag-quality'),
}
