// "평가" 메뉴 (결정 D): LLM 응답 피드백 + RAG 검색 품질 Online signal.

export type FeedbackVerdict = 'up' | 'down'
export type EvaluationTabKey = 'feedback' | 'rag-quality'

export interface FeedbackOut {
  id: number
  message_id: number
  session_id: number
  verdict: FeedbackVerdict
  note: string | null
  created_at: string
  user_email: string
}

export interface FeedbackIn {
  verdict: FeedbackVerdict
  note?: string
}

export interface RagQualityOnlineOut {
  id: number
  session_id: number
  query: string
  retrieved_count: number
  top_similarity: number
  top_rerank_score: number
  latency_ms: number
  linked_feedback: FeedbackVerdict | null
  created_at: string
}
