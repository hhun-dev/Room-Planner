import type { FeedbackOut, FeedbackVerdict, RagQualityOnlineOut } from '../evaluation'

function daysAgoISO(days: number, hour = 10, minute = 0): string {
  const d = new Date()
  d.setDate(d.getDate() - days)
  d.setHours(hour, minute, 0, 0)
  return d.toISOString()
}

const USER_EMAILS = [
  'demo@example.com',
  'alice@example.com',
  'brian@example.com',
  'casey@example.com',
]

const QUERIES = [
  '반려동물에 강한 소파 천 소재가 뭐야?',
  '북유럽 러그 매칭 추천',
  '소형 원룸 책상 배치',
  'L자 방 동선 팁',
  'LED 색온도 4000K vs 3000K',
  '원목 책장 관리 방법',
  '주방 아일랜드 필요성',
  '침실 조명 레이어링',
  '아이방 이층침대 선택 기준',
  '베란다 화분 배치',
]

const FEEDBACK_NOTES_UP = [
  '답변이 구체적이어서 좋았습니다.',
  '인용이 명확해 신뢰도가 높습니다.',
  '사진 있는 문서 인용이 도움 됐어요.',
]
const FEEDBACK_NOTES_DOWN = [
  '출처가 부실했습니다.',
  '질문 맥락을 잘못 이해한 것 같아요.',
  '수치 근거가 필요합니다.',
]

export const mockFeedbacks: FeedbackOut[] = Array.from({ length: 32 }, (_, i) => {
  const verdict: FeedbackVerdict = i % 3 === 0 ? 'down' : 'up'
  const hasNote = i % 5 === 0
  return {
    id: 500 + i,
    message_id: 10_000 + i * 7,
    session_id: 1000 + (i % 20),
    verdict,
    note: hasNote
      ? verdict === 'up'
        ? FEEDBACK_NOTES_UP[i % FEEDBACK_NOTES_UP.length]
        : FEEDBACK_NOTES_DOWN[i % FEEDBACK_NOTES_DOWN.length]
      : null,
    created_at: daysAgoISO(i % 14, 10 + (i % 8), (i * 11) % 60),
    user_email: USER_EMAILS[i % USER_EMAILS.length],
  }
})

export const mockRagQuality: RagQualityOnlineOut[] = Array.from({ length: 22 }, (_, i) => ({
  id: 700 + i,
  session_id: 1000 + (i % 20),
  query: QUERIES[i % QUERIES.length],
  retrieved_count: 5,
  top_similarity: Number((0.78 + (i % 11) * 0.015).toFixed(3)),
  top_rerank_score: Number((0.60 + (i % 15) * 0.025).toFixed(3)),
  latency_ms: 420 + ((i * 37) % 2200),
  linked_feedback: i % 4 === 0 ? 'up' : i % 7 === 0 ? 'down' : null,
  created_at: daysAgoISO(i % 14, 11, (i * 13) % 60),
}))
