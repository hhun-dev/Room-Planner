// JWT 페이로드 디코딩 — 만료 검사 전용. 서명 검증은 백엔드가 수행한다.

export interface JwtPayload {
  sub: number | string
  exp: number
  iat?: number
  email?: string
  role?: 'user' | 'admin'
}

export function decodeJwtPayload(token: string): JwtPayload | null {
  const parts = token.split('.')
  if (parts.length !== 3) return null
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4)
    const json = atob(padded)
    return JSON.parse(json) as JwtPayload
  } catch {
    return null
  }
}

export function isJwtExpired(token: string, now: number = Date.now()): boolean {
  const payload = decodeJwtPayload(token)
  if (!payload || typeof payload.exp !== 'number') return true
  return payload.exp * 1000 < now
}
