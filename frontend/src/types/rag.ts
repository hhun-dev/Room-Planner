// 백엔드 schemas/rag.py 미러. 1 source of truth = RagDocumentSummary.
// 청킹/파싱/임베딩 탭은 모든 문서의 데이터를 평탄화한 row 단위 테이블이고,
// store 가 cache 를 합쳐 ChunkRow / PageRow / EmbeddingRow 형태로 만들어 준다.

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

// store 가 만들어 주는 평탄화 row 타입. 외래 식별자(document_id) 를 같이 들고 있어
// 어떤 문서에서 나온 데이터인지 한 줄에서 바로 확인할 수 있다.
export interface ChunkRow extends ChunkOut {
  document_id: number
}
export interface PageRow extends PageOut {
  document_id: number
}
export interface EmbeddingRow extends EmbeddingSampleOut {
  document_id: number
}
