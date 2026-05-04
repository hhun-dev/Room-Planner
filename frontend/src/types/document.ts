// 백엔드 schemas/document.py 미러.

export type DocumentStatus = 'pending' | 'processing' | 'ready' | 'failed'
export type ParserName = 'auto' | 'pypdf' | 'pdfplumber' | 'unstructured' | 'opendataloader-pdf'

export interface DocumentOut {
  id: number
  uploaded_by_user_id: number
  filename: string
  title: string
  file_size: number
  mime_type: string
  parser_used: ParserName | null
  status: DocumentStatus
  error_message: string | null
  page_count: number | null
  chunk_count: number | null
  created_at: string
  updated_at: string | null
}

export interface DocumentChunkOut {
  id: number
  document_id: number
  chunk_index: number
  content: string
  page_number: number | null
  token_count: number | null
  created_at: string
}

export interface DocumentUploadResult {
  document: DocumentOut
}
