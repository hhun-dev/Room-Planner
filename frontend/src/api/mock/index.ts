import { STORAGE_KEYS } from '../../utils/constants'

export function isMockMode(): boolean {
  if (import.meta.env.VITE_USE_MOCK === 'true') return true
  try {
    return localStorage.getItem(STORAGE_KEYS.forceMock) === '1'
  } catch {
    return false
  }
}

// mock 모드에서 auth guard·guestOnly·자동 admin 로그인 등 "인증 우회" 경로를 허용할지.
// 기본은 DEV에서만 ON — 실수로 프로덕션 빌드에 VITE_USE_MOCK이 살아있어도 보호.
// 데모 배포처럼 프로덕션에서도 노-로그인 mock UX가 필요하면 빌드 시 VITE_ALLOW_MOCK_BYPASS=true.
export function isMockAuthBypassAllowed(): boolean {
  if (!isMockMode()) return false
  return import.meta.env.DEV || import.meta.env.VITE_ALLOW_MOCK_BYPASS === 'true'
}

export function delay(minMs = 150, maxMs = 400): Promise<void> {
  const ms = minMs + Math.random() * (maxMs - minMs)
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
