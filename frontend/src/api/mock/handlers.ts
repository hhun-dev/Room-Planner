import type { ApiError } from '../../types/common'
import type { ChatSessionOut, LLMProvider } from '../../types/chat'
import type { DocumentOut, DocumentStatus, ParserName } from '../../types/document'
import type { FeedbackIn } from '../../types/evaluation'
import type { LayoutIn } from '../../types/room'

import {
  mockSessions,
  mockMessagesBySession,
} from '../../types/mock/chat'
import { mockDocuments } from '../../types/mock/document'
import {
  mockChunkRows,
  mockParsingRows,
  mockEmbeddingRows,
  mockChunkDetail,
  mockParsingDetail,
  mockEmbeddingDetail,
} from '../../types/mock/rag'
import { mockFeedbacks, mockRagQuality } from '../../types/mock/evaluation'
import { mockRooms } from '../../types/mock/room'
import {
  mockAdminUser,
  mockUserFromEmail,
  buildMockLoginResponse,
} from '../../types/mock/auth'
import { PAGE_SIZE, STORAGE_KEYS } from '../../utils/constants'

export interface MockRequest {
  method: string
  path: string
  params: Record<string, string>
  body: unknown
}

export interface MockHandler {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH'
  pattern: RegExp
  handler: (req: MockRequest, match: RegExpMatchArray) => Promise<unknown>
}

// ---- localStorage persist for new sessions & rooms ----

function loadExtraSessions(): ChatSessionOut[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.mockSessions)
    if (!raw) return []
    const parsed = JSON.parse(raw) as ChatSessionOut[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function saveExtraSessions(list: ChatSessionOut[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.mockSessions, JSON.stringify(list))
  } catch {
    /* quota — 무시 */
  }
}

function loadRoomOverrides(): Record<number, LayoutIn> {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.mockRooms)
    return raw ? (JSON.parse(raw) as Record<number, LayoutIn>) : {}
  } catch {
    return {}
  }
}

function saveRoomOverride(id: number, layout: LayoutIn): void {
  const all = loadRoomOverrides()
  all[id] = layout
  try {
    localStorage.setItem(STORAGE_KEYS.mockRooms, JSON.stringify(all))
  } catch {
    /* ignore */
  }
}

function getAllSessions(): ChatSessionOut[] {
  // extras (localStorage) + defaults. extras는 앞 (최신).
  return [...loadExtraSessions(), ...mockSessions]
}

function makeApiError(status: number, code: string, message: string): ApiError {
  return { status, code, message }
}

// ---- handler catalog ----

export const mockHandlers: MockHandler[] = [
  // ===== Auth =====
  {
    method: 'POST',
    pattern: /^\/auth\/login$/,
    handler: async (req) => {
      const body = (req.body ?? {}) as { email?: string; password?: string }
      const email = body.email ?? 'demo@example.com'
      const user = mockUserFromEmail(email)
      return buildMockLoginResponse(user)
    },
  },
  {
    method: 'GET',
    pattern: /^\/auth\/me$/,
    handler: async () => mockAdminUser,
  },
  {
    method: 'POST',
    pattern: /^\/auth\/logout$/,
    handler: async () => undefined,
  },

  // ===== Chat =====
  {
    method: 'GET',
    pattern: /^\/chat\/sessions$/,
    handler: async (req) => {
      const cursor = req.params.cursor ?? null
      const limit = Number(req.params.limit ?? String(PAGE_SIZE))
      const offset = cursor && cursor !== 'null' ? Number(cursor) : 0
      const all = getAllSessions()
      const items = all.slice(offset, offset + limit)
      const nextCursor = offset + limit < all.length ? String(offset + limit) : null
      return { items, nextCursor, total: all.length }
    },
  },
  {
    method: 'POST',
    pattern: /^\/chat\/sessions$/,
    handler: async (req) => {
      const body = (req.body ?? {}) as { llm?: LLMProvider; title?: string }
      const extras = loadExtraSessions()
      const id = 90_000 + Math.floor(Date.now() % 1_000_000)
      const now = new Date().toISOString()
      const session: ChatSessionOut = {
        id,
        user_id: 1,
        title: body.title ?? '새 대화',
        llm: body.llm ?? 'openai',
        created_at: now,
        updated_at: now,
        message_count: 0,
        last_message_preview: null,
      }
      extras.unshift(session)
      saveExtraSessions(extras)
      return session
    },
  },
  {
    method: 'GET',
    pattern: /^\/chat\/sessions\/(\d+)\/messages$/,
    handler: async (_req, match) => {
      const id = Number(match[1])
      return mockMessagesBySession[id] ?? []
    },
  },

  // ===== Documents =====
  {
    method: 'GET',
    pattern: /^\/documents$/,
    handler: async () => mockDocuments,
  },
  {
    method: 'POST',
    pattern: /^\/documents$/,
    handler: async (req) => {
      let filename = 'uploaded.pdf'
      let size = 1_000_000
      if (req.body instanceof FormData) {
        const f = req.body.get('file')
        if (f instanceof File) {
          filename = f.name
          size = f.size
        }
      }
      const doc: DocumentOut = {
        id: 900 + Math.floor(Date.now() % 10_000),
        uploaded_by_user_id: 1,
        filename,
        title: filename.replace(/\.[^.]+$/, ''),
        file_size: size,
        mime_type: 'application/pdf',
        parser_used: null as ParserName | null,
        status: 'pending' as DocumentStatus,
        error_message: null,
        page_count: null,
        chunk_count: null,
        created_at: new Date().toISOString(),
        updated_at: null,
      }
      return doc
    },
  },
  {
    method: 'DELETE',
    pattern: /^\/documents\/(\d+)$/,
    handler: async () => undefined,
  },

  // ===== RAG =====
  { method: 'GET', pattern: /^\/rag\/chunks$/, handler: async () => ({ items: mockChunkRows }) },
  { method: 'GET', pattern: /^\/rag\/parsings$/, handler: async () => ({ items: mockParsingRows }) },
  { method: 'GET', pattern: /^\/rag\/embeddings$/, handler: async () => ({ items: mockEmbeddingRows }) },
  {
    method: 'GET',
    pattern: /^\/rag\/chunks\/(\d+)\/detail$/,
    handler: async (_r, m) => mockChunkDetail(Number(m[1])),
  },
  {
    method: 'GET',
    pattern: /^\/rag\/parsings\/(\d+)\/detail$/,
    handler: async (_r, m) => mockParsingDetail(Number(m[1])),
  },
  {
    method: 'GET',
    pattern: /^\/rag\/embeddings\/(\d+)\/detail$/,
    handler: async (_r, m) => mockEmbeddingDetail(Number(m[1])),
  },

  // ===== Evaluation =====
  { method: 'GET', pattern: /^\/evaluation\/feedbacks$/, handler: async () => ({ items: mockFeedbacks }) },
  { method: 'GET', pattern: /^\/evaluation\/rag-quality$/, handler: async () => ({ items: mockRagQuality }) },
  {
    method: 'POST',
    pattern: /^\/chat\/messages\/(\d+)\/feedback$/,
    handler: async (req, match) => {
      const body = (req.body ?? {}) as FeedbackIn
      return {
        id: 9000 + Math.floor(Date.now() % 10_000),
        message_id: Number(match[1]),
        session_id: 0,
        verdict: body.verdict,
        note: body.note ?? null,
        created_at: new Date().toISOString(),
        user_email: 'demo@example.com',
      }
    },
  },

  // ===== Rooms =====
  { method: 'GET', pattern: /^\/rooms$/, handler: async () => mockRooms },
  {
    method: 'GET',
    pattern: /^\/rooms\/(\d+)$/,
    handler: async (_r, m) => {
      const id = Number(m[1])
      const room = mockRooms.find((r) => r.id === id)
      if (!room) throw makeApiError(404, 'NOT_FOUND', '방을 찾을 수 없습니다.')
      const overrides = loadRoomOverrides()
      const override = overrides[id]
      if (override) {
        return { ...room, items: override.items, occupancy: override.occupancy, updated_at: new Date().toISOString() }
      }
      return room
    },
  },
  {
    method: 'PUT',
    pattern: /^\/rooms\/(\d+)\/layout$/,
    handler: async (req, m) => {
      const body = (req.body ?? {}) as LayoutIn
      saveRoomOverride(Number(m[1]), body)
      return undefined
    },
  },
]

export async function matchMockHandler(
  method: string,
  path: string,
  body: unknown,
  params: URLSearchParams,
): Promise<unknown> {
  for (const h of mockHandlers) {
    if (h.method !== method) continue
    const match = path.match(h.pattern)
    if (!match) continue
    const req: MockRequest = {
      method,
      path,
      body,
      params: Object.fromEntries(params.entries()),
    }
    return h.handler(req, match)
  }
  throw makeApiError(404, 'MOCK_NO_HANDLER', `No mock handler for ${method} ${path}`)
}
