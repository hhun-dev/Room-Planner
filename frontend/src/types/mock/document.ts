import type { DocumentOut, DocumentStatus, ParserName } from '../document'

const DOC_TITLES = [
  '2026 인테리어 트렌드 가이드',
  '소형 공간 가구 배치 매뉴얼',
  '가구 소재별 반려동물 친화도',
  '북유럽 인테리어 스타일 레퍼런스',
  '조명 색온도 가이드',
  'Ergonomic Workspace Standards',
  '주거 공간 수납 매뉴얼',
  'L자 방 활용 사례집',
  '침실 조명 배치 기법',
  '주방 동선 최적화 핸드북',
  '서재 구성 레퍼런스',
  '스캔 PDF 테스트 파일',
]

function daysAgoISO(days: number, hour = 12): string {
  const d = new Date()
  d.setDate(d.getDate() - days)
  d.setHours(hour, 0, 0, 0)
  return d.toISOString()
}

interface DocSpec {
  id: number
  title: string
  status: DocumentStatus
  parser: ParserName | null
  size: number
  pages: number | null
  chunks: number | null
  daysAgo: number
  error?: string
}

const SPECS: DocSpec[] = [
  // ready (3)
  { id: 1, title: DOC_TITLES[0], status: 'ready', parser: 'pdfplumber', size: 2_400_000, pages: 42, chunks: 128, daysAgo: 14 },
  { id: 2, title: DOC_TITLES[1], status: 'ready', parser: 'pypdf', size: 890_000, pages: 16, chunks: 48, daysAgo: 10 },
  { id: 3, title: DOC_TITLES[2], status: 'ready', parser: 'unstructured', size: 1_200_000, pages: 22, chunks: 66, daysAgo: 6 },
  // processing (3)
  { id: 4, title: DOC_TITLES[3], status: 'processing', parser: 'pdfplumber', size: 3_100_000, pages: null, chunks: null, daysAgo: 0 },
  { id: 5, title: DOC_TITLES[4], status: 'processing', parser: 'auto', size: 1_800_000, pages: null, chunks: null, daysAgo: 0 },
  { id: 6, title: DOC_TITLES[5], status: 'processing', parser: 'pypdf', size: 540_000, pages: null, chunks: null, daysAgo: 1 },
  // pending (3)
  { id: 7, title: DOC_TITLES[6], status: 'pending', parser: null, size: 2_100_000, pages: null, chunks: null, daysAgo: 0 },
  { id: 8, title: DOC_TITLES[7], status: 'pending', parser: null, size: 780_000, pages: null, chunks: null, daysAgo: 0 },
  { id: 9, title: DOC_TITLES[8], status: 'pending', parser: null, size: 1_500_000, pages: null, chunks: null, daysAgo: 0 },
  // failed (3)
  { id: 10, title: DOC_TITLES[9], status: 'failed', parser: 'pypdf', size: 640_000, pages: 0, chunks: 0, daysAgo: 3, error: 'Scanned PDF not supported — OCR required' },
  { id: 11, title: DOC_TITLES[10], status: 'failed', parser: 'unstructured', size: 1_030_000, pages: 0, chunks: 0, daysAgo: 4, error: 'Corrupted PDF structure — cannot parse' },
  { id: 12, title: DOC_TITLES[11], status: 'failed', parser: 'pypdf', size: 4_800_000, pages: 0, chunks: 0, daysAgo: 7, error: 'Scanned PDF not supported — OCR required' },
]

export const mockDocuments: DocumentOut[] = SPECS.map((s) => ({
  id: s.id,
  uploaded_by_user_id: 1,
  filename: `${s.title.replace(/\s+/g, '_')}.pdf`,
  title: s.title,
  file_size: s.size,
  mime_type: 'application/pdf',
  parser_used: s.parser,
  status: s.status,
  error_message: s.error ?? null,
  page_count: s.pages,
  chunk_count: s.chunks,
  created_at: daysAgoISO(s.daysAgo),
  updated_at: s.status === 'ready' || s.status === 'failed' ? daysAgoISO(Math.max(0, s.daysAgo - 1)) : null,
}))
