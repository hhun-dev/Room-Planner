import type { CitationOut, StreamEvent } from '../types/chat'
import type { ApiError } from '../types/common'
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
  const token = localStorage.getItem(STORAGE_KEYS.token)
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
    const error: ApiError = {
      code: 'NETWORK_ERROR',
      message: e instanceof Error ? e.message : 'Streaming request failed',
      status: 0,
    }
    yield { type: 'error', error }
    return
  }

  if (!res.ok || !res.body) {
    yield {
      type: 'error',
      error: { code: `HTTP_${res.status}`, message: res.statusText, status: res.status },
    }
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

function parseSseFrame(frame: string): StreamEvent | null {
  const trimmed = frame.trim()
  if (!trimmed) return null
  let eventName = 'message'
  const dataLines: string[] = []
  for (const line of trimmed.split('\n')) {
    if (line.startsWith('event:')) eventName = line.slice(6).trim()
    else if (line.startsWith('data:')) dataLines.push(line.slice(5).trim())
  }
  if (dataLines.length === 0) return null
  const payload = dataLines.join('\n')
  try {
    const json = JSON.parse(payload) as Record<string, unknown>
    if (eventName === 'token') {
      return { type: 'token', text: String(json.text ?? '') }
    }
    if (eventName === 'citations') {
      return { type: 'citations', citations: Array.isArray(json.citations) ? (json.citations as CitationOut[]) : [] }
    }
    if (eventName === 'done') {
      return { type: 'done', messageId: Number(json.messageId ?? 0) }
    }
    if (eventName === 'error') {
      const err = json.error as ApiError | undefined
      return {
        type: 'error',
        error: err ?? { code: 'UNKNOWN', message: 'Unknown streaming error', status: 0 },
      }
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
  yield { type: 'citations', citations: mockStreamedCitations }
  yield { type: 'done', messageId: 99_999 }
}

function chunksOf(s: string, step: number): string[] {
  const out: string[] = []
  for (let i = 0; i < s.length; i += step) out.push(s.slice(i, i + step))
  return out
}
