import type {
  ChunkDetail,
  ChunkRowOut,
  EmbeddingDetail,
  EmbeddingRowOut,
  EmbeddingSample,
  ParsingDetail,
  ParsingRowOut,
} from '../rag'
import type { DocumentChunkOut } from '../document'
import { mockDocuments } from './document'

function daysAgoISO(days: number, hour = 12): string {
  const d = new Date()
  d.setDate(d.getDate() - days)
  d.setHours(hour, 0, 0, 0)
  return d.toISOString()
}

const EXTRA_DOC_TITLES = [
  '인테리어 용어 사전 2025',
  '공간 심리학 기초',
  '친환경 자재 카탈로그',
  '포인트 컬러 조합 매뉴얼',
  '가구 수명 관리 가이드',
  '미니멀 리빙 실전',
  'DIY 공구 핸드북',
  '원목 가공 프로세스',
  '조명 설계 표준 (KS)',
  '러그 소재 비교',
]

const ALL_DOCS: Array<{ id: number; title: string }> = [
  ...mockDocuments.filter((d) => d.status === 'ready').map((d) => ({ id: d.id, title: d.title })),
  ...EXTRA_DOC_TITLES.map((t, i) => ({ id: 100 + i, title: t })),
]

export const mockChunkRows: ChunkRowOut[] = ALL_DOCS.map((d, i) => {
  const chunkCount = 24 + ((i * 7) % 120)
  const avg = 640 + ((i * 13) % 160)
  return {
    document_id: d.id,
    document_title: d.title,
    chunk_count: chunkCount,
    avg_tokens: avg,
    total_tokens: chunkCount * avg,
    duration_ms: 500 + ((i * 120) % 3500),
    created_at: daysAgoISO(2 + (i % 25)),
  }
})

const PARSERS = ['auto', 'pypdf', 'pdfplumber', 'unstructured']

export const mockParsingRows: ParsingRowOut[] = ALL_DOCS.map((d, i) => ({
  document_id: d.id,
  document_title: d.title,
  parser_used: PARSERS[i % PARSERS.length],
  page_count: 8 + ((i * 5) % 60),
  table_count: (i * 3) % 12,
  warning_count: i % 4,
  duration_ms: 800 + ((i * 90) % 4000),
  created_at: daysAgoISO(2 + (i % 25)),
}))

const MODELS = ['text-embedding-3-small', 'text-embedding-3-small', 'text-embedding-ada-002']

export const mockEmbeddingRows: EmbeddingRowOut[] = ALL_DOCS.map((d, i) => {
  const chunkCount = 24 + ((i * 7) % 120)
  const avg = 640 + ((i * 13) % 160)
  const tokens = chunkCount * avg
  const model = MODELS[i % MODELS.length]
  const costPerMToken = model === 'text-embedding-3-small' ? 0.02 : 0.10
  return {
    document_id: d.id,
    document_title: d.title,
    chunk_count: chunkCount,
    tokens_embedded: tokens,
    model,
    cost_usd: Number(((tokens / 1_000_000) * costPerMToken).toFixed(5)),
    duration_ms: 300 + ((i * 60) % 2500),
    created_at: daysAgoISO(2 + (i % 25)),
  }
})

export function mockChunkDetail(documentId: number): ChunkDetail {
  const row = mockChunkRows.find((r) => r.document_id === documentId)
  const count = Math.min(10, row?.chunk_count ?? 10)
  const chunks: DocumentChunkOut[] = []
  for (let i = 0; i < count; i++) {
    chunks.push({
      id: documentId * 1000 + i,
      document_id: documentId,
      chunk_index: i,
      content: `Chunk #${i + 1} 샘플 — "${row?.document_title ?? '문서'}" 의 ${i + 1}번째 조각. CHUNK_SIZE=800, OVERLAP=120 규약 준수.`,
      page_number: 1 + Math.floor(i / 2),
      token_count: 720 + ((i * 17) % 160),
      created_at: row?.created_at ?? new Date().toISOString(),
    })
  }
  return { chunks }
}

export function mockParsingDetail(documentId: number): ParsingDetail {
  const row = mockParsingRows.find((r) => r.document_id === documentId)
  const pageCount = Math.min(6, row?.page_count ?? 6)
  const pages: ParsingDetail['pages'] = []
  for (let p = 1; p <= pageCount; p++) {
    pages.push({
      page_number: p,
      extracted_text: `페이지 ${p} — ${row?.document_title ?? '문서'} (${row?.parser_used ?? 'auto'}) 샘플 추출 텍스트. 본문 일부 미리보기…`,
      has_table: p % 3 === 0,
      warnings: p === 2 ? ['Low-resolution image detected'] : [],
    })
  }
  return { pages }
}

export function mockEmbeddingDetail(documentId: number): EmbeddingDetail {
  const row = mockEmbeddingRows.find((r) => r.document_id === documentId)
  const sampleCount = Math.min(6, row?.chunk_count ?? 6)
  const samples: EmbeddingSample[] = []
  for (let i = 0; i < sampleCount; i++) {
    samples.push({
      chunk_id: documentId * 1000 + i,
      preview_vector: Array.from({ length: 8 }, (_, k) =>
        Number((Math.sin(documentId + i * 1.3 + k * 0.7) * 0.5).toFixed(4)),
      ),
      dim: 1536,
    })
  }
  return { samples }
}
