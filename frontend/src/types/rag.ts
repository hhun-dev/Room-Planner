// 백엔드 "RAG 결과 관리" 탭 응답 형상. 하이브리드 C 결정(요약 테이블 + 행 클릭 drawer).
// 백엔드는 M4 이후 이 형상을 schemas/rag.py에 반영.

import type { DocumentChunkOut } from './document'

export type RagTabKey = 'chunk' | 'parsing' | 'embedding'

export interface ChunkRowOut {
  document_id: number
  document_title: string
  chunk_count: number
  avg_tokens: number
  total_tokens: number
  duration_ms: number
  created_at: string
}

export interface ParsingRowOut {
  document_id: number
  document_title: string
  parser_used: string
  page_count: number
  table_count: number
  warning_count: number
  duration_ms: number
  created_at: string
}

export interface EmbeddingRowOut {
  document_id: number
  document_title: string
  chunk_count: number
  tokens_embedded: number
  model: string
  cost_usd: number
  duration_ms: number
  created_at: string
}

export interface ChunkDetail {
  chunks: DocumentChunkOut[]
}

export interface ParsingPage {
  page_number: number
  extracted_text: string
  has_table: boolean
  warnings: string[]
}

export interface ParsingDetail {
  pages: ParsingPage[]
}

export interface EmbeddingSample {
  chunk_id: number
  preview_vector: number[]   // 앞 8차원만
  dim: number                 // 실제 차원(1536)
}

export interface EmbeddingDetail {
  samples: EmbeddingSample[]
}

export type DetailPayload =
  | { type: 'chunk'; id: number; data: ChunkDetail }
  | { type: 'parsing'; id: number; data: ParsingDetail }
  | { type: 'embedding'; id: number; data: EmbeddingDetail }
