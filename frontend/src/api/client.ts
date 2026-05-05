import type { ApiError } from '../types/common'
import { STORAGE_KEYS } from '../utils/constants'
import { isMockMode, delay } from './mock'
import { matchMockHandler } from './mock/handlers'

export interface FetchOptions extends Omit<RequestInit, 'body'> {
  skipAuth?: boolean
  params?: Record<string, unknown>
  body?: unknown
}

const BASE_URL: string = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

let unauthorizedHandler: (() => void) | null = null
export function setUnauthorizedHandler(fn: () => void): void {
  unauthorizedHandler = fn
}

// 동시에 진행 중인 요청들을 한 번에 끊기 위한 글로벌 abort controller.
// 한 요청이 401 을 받으면 이 controller 를 abort 해서 in-flight 다른 fetch 들이
// AbortError 로 즉시 종료된다. 그 다음 새 controller 로 교체.
let globalAbortController = new AbortController()

function buildQueryString(params: Record<string, unknown> | undefined): string {
  if (!params) return ''
  const sp = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v === null || v === undefined) continue
    sp.set(k, String(v))
  }
  const s = sp.toString()
  return s ? `?${s}` : ''
}

function isApiError(value: unknown): value is ApiError {
  return typeof value === 'object' && value !== null
    && 'code' in value && 'message' in value && 'status' in value
}

function normalizeError(e: unknown, fallbackStatus = 0): ApiError {
  if (isApiError(e)) return e
  const message = e instanceof Error ? e.message : 'Network error'
  return { code: 'NETWORK_ERROR', message, status: fallbackStatus }
}

function buildHttpError(status: number, detail: unknown, statusText: string): ApiError {
  const code = (typeof detail === 'object' && detail !== null && 'code' in detail)
    ? String((detail as { code: unknown }).code)
    : `HTTP_${status}`
  const message = (typeof detail === 'object' && detail !== null && 'message' in detail)
    ? String((detail as { message: unknown }).message)
    : (statusText || `Request failed with status ${status}`)
  return { code, message, status, detail }
}

export async function fetchClient<T>(path: string, opts: FetchOptions = {}): Promise<T> {
  const { skipAuth, params, body, headers, method = 'GET', signal: externalSignal, ...rest } = opts
  const qs = buildQueryString(params)

  if (isMockMode()) {
    await delay()
    const sp = new URLSearchParams(qs.startsWith('?') ? qs.slice(1) : '')
    try {
      const result = await matchMockHandler(method, path, body, sp)
      return result as T
    } catch (e) {
      const err = normalizeError(e, 500)
      if (err.status === 401) unauthorizedHandler?.()
      throw err
    }
  }

  const reqHeaders = new Headers(headers)
  if (!skipAuth) {
    const token = sessionStorage.getItem(STORAGE_KEYS.token)
    if (token) reqHeaders.set('Authorization', `Bearer ${token}`)
  }

  let payload: BodyInit | undefined
  if (body !== undefined && body !== null) {
    if (typeof body === 'string' || body instanceof FormData || body instanceof Blob) {
      payload = body
    } else {
      payload = JSON.stringify(body)
      if (!reqHeaders.has('Content-Type')) reqHeaders.set('Content-Type', 'application/json')
    }
  }

  const url = `${BASE_URL}${path}${qs}`
  // 외부에서 별도 signal 을 넘기면 두 신호 중 어느 쪽이라도 abort 되면 fetch 가 끊긴다.
  const signal = externalSignal
    ? AbortSignal.any([externalSignal, globalAbortController.signal])
    : globalAbortController.signal
  let res: Response
  try {
    res = await fetch(url, { ...rest, method, headers: reqHeaders, body: payload, signal })
  } catch (e) {
    throw normalizeError(e)
  }

  if (res.status === 204) return undefined as T
  if (res.status === 401) {
    // 다른 in-flight 요청들도 즉시 종료. 새 controller 로 교체해 다음 요청부터는 다시 정상 동작.
    globalAbortController.abort()
    globalAbortController = new AbortController()
    unauthorizedHandler?.()
    throw { code: 'UNAUTHORIZED', message: '인증이 만료되었습니다.', status: 401 } satisfies ApiError
  }
  if (!res.ok) {
    let detail: unknown
    try {
      detail = await res.json()
    } catch {
      /* no body */
    }
    throw buildHttpError(res.status, detail, res.statusText)
  }

  try {
    const data = (await res.json()) as T
    return data
  } catch {
    return undefined as T
  }
}
