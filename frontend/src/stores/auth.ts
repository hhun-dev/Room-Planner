import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { UserOut } from '@/types/auth'
import { authApi } from '@/api/auth'
import { isMockMode, isMockAuthBypassAllowed } from '@/api/mock'
import { buildMockLoginResponse, mockAdminUser, mockUserFromEmail } from '@/types/mock/auth'
import { resetUserScopedStores } from '@/plugins/pinia'
import { DAILY_CALL_LIMIT, STORAGE_KEYS } from '@/utils/constants'

export type AuthStatus = 'idle' | 'loading' | 'error'

function todayKey(): string {
  return new Date().toISOString().slice(0, 10)
}

function loadCachedUser(): UserOut | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEYS.user)
    return raw ? (JSON.parse(raw) as UserOut) : null
  } catch {
    return null
  }
}

function loadDailyCount(): number {
  const today = todayKey()
  const savedDate = localStorage.getItem(STORAGE_KEYS.dailyCallDate)
  if (savedDate === today) {
    return Number(localStorage.getItem(STORAGE_KEYS.dailyCallCount) ?? '0')
  }
  localStorage.setItem(STORAGE_KEYS.dailyCallDate, today)
  localStorage.setItem(STORAGE_KEYS.dailyCallCount, '0')
  return 0
}

export const useAuthStore = defineStore('auth', () => {
  const user = ref<UserOut | null>(loadCachedUser())
  const token = ref<string | null>(sessionStorage.getItem(STORAGE_KEYS.token))
  const status = ref<AuthStatus>('idle')
  const dailyCallCount = ref<number>(loadDailyCount())

  const isAuthenticated = computed(() => !!user.value && !!token.value)
  const isAdmin = computed(() => user.value?.role === 'admin')
  const remainingCalls = computed(() => Math.max(0, DAILY_CALL_LIMIT - dailyCallCount.value))

  function persistUser(u: UserOut | null): void {
    if (u) sessionStorage.setItem(STORAGE_KEYS.user, JSON.stringify(u))
    else sessionStorage.removeItem(STORAGE_KEYS.user)
  }

  function persistDailyCount(): void {
    localStorage.setItem(STORAGE_KEYS.dailyCallDate, todayKey())
    localStorage.setItem(STORAGE_KEYS.dailyCallCount, String(dailyCallCount.value))
  }

  async function login(email: string, password: string): Promise<void> {
    status.value = 'loading'
    try {
      const res = isMockMode()
        ? buildMockLoginResponse(mockUserFromEmail(email))
        : await authApi.login({ email, password })
      token.value = res.access_token
      user.value = res.user
      sessionStorage.setItem(STORAGE_KEYS.token, res.access_token)
      persistUser(res.user)
      status.value = 'idle'
    } catch (e) {
      status.value = 'error'
      throw e
    }
  }

  async function fetchMe(): Promise<void> {
    if (!token.value) throw new Error('No token')
    const me = await authApi.me()
    user.value = me
    persistUser(me)
  }

  async function restoreSession(): Promise<void> {
    if (token.value) {
      try {
        await fetchMe()
      } catch {
        logout()
      }
      return
    }
    // 데모 편의: mock + DEV(또는 VITE_ALLOW_MOCK_BYPASS=true)에서만 admin 자동 로그인.
    // 프로덕션 빌드에서 실수로 mock이 켜지더라도 auto-admin 은 일어나지 않음.
    if (isMockAuthBypassAllowed()) {
      const res = buildMockLoginResponse(mockAdminUser)
      token.value = res.access_token
      user.value = res.user
      sessionStorage.setItem(STORAGE_KEYS.token, res.access_token)
      persistUser(res.user)
    }
  }

  function logout(): void {
    user.value = null
    token.value = null
    status.value = 'idle'
    sessionStorage.removeItem(STORAGE_KEYS.token)
    persistUser(null)
    // stores 일괄 reset.
    resetUserScopedStores(['auth'])
  }

  function incrementCallCount(): void {
    // 날짜가 바뀌었으면 리셋
    const today = todayKey()
    const savedDate = localStorage.getItem(STORAGE_KEYS.dailyCallDate)
    if (savedDate !== today) dailyCallCount.value = 0
    dailyCallCount.value += 1
    persistDailyCount()
  }

  return {
    user,
    token,
    status,
    dailyCallCount,
    isAuthenticated,
    isAdmin,
    remainingCalls,
    login,
    fetchMe,
    restoreSession,
    logout,
    incrementCallCount,
  }
})
