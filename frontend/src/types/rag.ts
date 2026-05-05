// 백엔드 schemas/rag.py 미러. 1 source of truth = RagDocumentSummary.
// 3탭(청킹/파싱/임베딩)은 같은 row 를 다른 컬럼 subset 으로 표시.

export type RagTabKey = 'chunk' | 'parsing' | 'embedding'

// 통합 RAG 화면 탭. 'documents' 는 문서 목록 + 업로드, 나머지는 RagTabKey 와 동일.
export type RagViewTab = 'documents' | RagTabKey

export interface RagDocumentSummary {
  document_id: number
  document_title: string
  source_type: 'pdf' | 'md' | 'txt'
  status: 'pending' | 'processing' | 'ready' | 'failed'
  used_parser: string | null
  byte_size: number
  page_count: number | null
  chunk_count: number
  total_tokens: number
  avg_tokens: number
  table_count: number
  created_at: string
}

export interface RagDocumentListOut {
  items: RagDocumentSummary[]
}

export interface ChunkOut {
  id: number
  chunk_index: number
  content: string
  token_count: number
  page_number: number | null
}

export interface ChunkDetailOut {
  chunks: ChunkOut[]
}

export interface PageOut {
  page_number: number
  extracted_text: string
  char_count: number
  table_count: number
  has_ocr: boolean
}

export interface ParsingDetailOut {
  pages: PageOut[]
}

export interface EmbeddingSampleOut {
  chunk_id: number
  preview_vector: number[]
  dim: number
}

export interface EmbeddingDetailOut {
  samples: EmbeddingSampleOut[]
}

export type DetailPayload =
  | { type: 'chunk'; documentId: number; data: ChunkDetailOut }
  | { type: 'parsing'; documentId: number; data: ParsingDetailOut }
  | { type: 'embedding'; documentId: number; data: EmbeddingDetailOut }
