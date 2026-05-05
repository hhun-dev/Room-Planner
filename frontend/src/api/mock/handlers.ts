import type { ApiError } from '../../types/common'
import type { ChatSessionOut, LLMProvider } from '../../types/chat'

import {
  mockSessions,
  mockMessagesBySession,
} from '../../types/mock/chat'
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

// ---- localStorage persist for new sessions ----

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
      const email = body.email ?? ''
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
      const limit = Number(req.params.limit ?? String(PAGE_SIZE))
      const offset = Number(req.params.offset ?? '0')
      const all = getAllSessions()
      const items = all.slice(offset, offset + limit)
      return { items }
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
        title: body.title ?? '새 대화',
        llm_provider: body.llm ?? 'openai',
        created_at: now,
        updated_at: now,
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
      return { items: mockMessagesBySession[id] ?? [] }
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
