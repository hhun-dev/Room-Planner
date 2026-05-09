import type { ChatLayoutPayload, CitationOut, StreamEvent } from '../types/chat'
import { STORAGE_KEYS } from '../utils/constants'
import { isMockMode, sleep } from './mock'
import { mockStreamedAnswer, mockStreamedCitations } from '../types/mock/chat'

const BASE_URL: string = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

export interface StreamingOptions {
  signal?: AbortSignal
}

export async function* postStreaming(
  path: string,
  body: unknown,
  opts: StreamingOptions = {},
): AsyncGenerator<StreamEvent, void, void> {
  if (isMockMode()) {
    yield* mockStream(opts.signal)
    return
  }

  const headers = new Headers({
    'Content-Type': 'application/json',
    Accept: 'text/event-stream',
  })
  const token = sessionStorage.getItem(STORAGE_KEYS.token)
  if (token) headers.set('Authorization', `Bearer ${token}`)

  let res: Response
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: opts.signal,
    })
  } catch (e) {
    yield { type: 'error', message: e instanceof Error ? e.message : 'Streaming request failed' }
    return
  }

  if (!res.ok || !res.body) {
    yield { type: 'error', message: `HTTP ${res.status} ${res.statusText}` }
    return
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  try {
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const frames = buffer.split('\n\n')
      buffer = frames.pop() ?? ''
      for (const frame of frames) {
        const ev = parseSseFrame(frame)
        if (ev) yield ev
      }
    }
    const tail = parseSseFrame(buffer)
    if (tail) yield tail
  } finally {
    reader.releaseLock()
  }
}

// 백엔드 SSE: data: {"type":"token"|"final"|"error", ...}\n\n
// event: 헤더는 사용하지 않음 (rag_service.py 21-22, 173-267).
function parseSseFrame(frame: string): StreamEvent | null {
  const trimmed = frame.trim()
  if (!trimmed) return null
  const dataLines: string[] = []
  for (const line of trimmed.split('\n')) {
    if (line.startsWith('data:')) dataLines.push(line.slice(5).trim())
  }
  if (dataLines.length === 0) return null
  try {
    const json = JSON.parse(dataLines.join('\n')) as Record<string, unknown>
    const t = json.type
    if (t === 'token') {
      return { type: 'token', text: String(json.content ?? '') }
    }
    if (t === 'final') {
      const cits = Array.isArray(json.citations) ? (json.citations as CitationOut[]) : []
      // layout 은 LLM 응답에서 추출된 가구 배치. items 가 배열일 때만 통과.
      let layout: ChatLayoutPayload | null = null
      const rawLayout = json.layout
      if (rawLayout && typeof rawLayout === 'object') {
        const items = (rawLayout as { items?: unknown }).items
        if (Array.isArray(items)) layout = { items }
      }
      return {
        type: 'final',
        messageId: Number(json.message_id ?? 0),
        content: typeof json.content === 'string' ? json.content : '',
        citations: cits,
        createdAt: String(json.created_at ?? new Date().toISOString()),
        layout,
        promptTokens: typeof json.prompt_tokens === 'number' ? json.prompt_tokens : null,
        completionTokens: typeof json.completion_tokens === 'number' ? json.completion_tokens : null,
        cachedTokens: typeof json.cached_tokens === 'number' ? json.cached_tokens : null,
      }
    }
    if (t === 'error') {
      return { type: 'error', message: String(json.message ?? 'Unknown streaming error') }
    }
    return null
  } catch {
    return null
  }
}

async function* mockStream(signal?: AbortSignal): AsyncGenerator<StreamEvent, void, void> {
  const chunks = chunksOf(mockStreamedAnswer, 2)
  for (const chunk of chunks) {
    if (signal?.aborted) return
    await sleep(45)
    yield { type: 'token', text: chunk }
  }
  yield {
    type: 'final',
    messageId: 99_999,
    content: mockStreamedAnswer,
    citations: mockStreamedCitations,
    createdAt: new Date().toISOString(),
    layout: null,
    promptTokens: null,
    completionTokens: null,
    cachedTokens: null,
  }
}

function chunksOf(s: string, step: number): string[] {
  const out: string[] = []
  for (let i = 0; i < s.length; i += step) out.push(s.slice(i, i + step))
  return out
}
