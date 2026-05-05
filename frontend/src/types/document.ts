// 백엔드 schemas/document.py 미러.

export type DocumentStatus = 'pending' | 'processing' | 'ready' | 'failed'
export type SourceType = 'pdf' | 'md' | 'txt'

export interface DocumentOut {
  id: number
  title: string
  source_type: SourceType
  byte_size: number
  page_count: number | null
  used_parser: string | null
  status: DocumentStatus
  error_message: string | null
  created_at: string
}

export interface DocumentListOut {
  items: DocumentOut[]
}
