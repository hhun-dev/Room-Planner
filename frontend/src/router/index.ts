import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { isMockAuthBypassAllowed } from '@/api/mock'

declare module 'vue-router' {
  interface RouteMeta {
    requiresAuth?: boolean
    public?: boolean
    guestOnly?: boolean
    layout?: 'app' | 'bare'
    title?: string
  }
}

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'login',
    component: () => import('@/views/LoginView.vue'),
    meta: { public: true, guestOnly: true, layout: 'bare', title: '로그인' },
  },
  { path: '/', redirect: '/chat' },
  {
    path: '/chat',
    name: 'chat',
    component: () => import('@/views/ChatView.vue'),
    meta: { requiresAuth: true, layout: 'app', title: '채팅' },
  },
  {
    path: '/chat/:sessionId(\\d+)',
    name: 'chat-session',
    component: () => import('@/views/ChatView.vue'),
    meta: { requiresAuth: true, layout: 'app', title: '채팅' },
  },
  {
    path: '/documents',
    name: 'documents',
    component: () => import('@/views/DocumentsView.vue'),
    meta: { requiresAuth: true, layout: 'app', title: 'RAG 파일 관리' },
  },
  {
    path: '/rag-results',
    name: 'rag-results',
    component: () => import('@/views/RagResultsView.vue'),
    meta: { requiresAuth: true, layout: 'app', title: 'RAG 결과 관리' },
  },
  {
    path: '/evaluation',
    name: 'evaluation',
    component: () => import('@/views/EvaluationView.vue'),
    meta: { requiresAuth: true, layout: 'app', title: '평가' },
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/views/NotFoundView.vue'),
    meta: { public: true, layout: 'bare', title: '404' },
  },
]

export const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior() {
    return { top: 0 }
  },
})

router.beforeEach(async (to) => {
  const auth = useAuthStore()
  // 토큰은 있는데 user 복원이 안 된 경우 → fetchMe 시도
  if (auth.token && !auth.user) {
    try {
      await auth.fetchMe()
    } catch {
      auth.logout()
    }
  }
  // 데모 편의: mock 모드에선 모든 라우트 접근 허용 (로그인 없이 둘러보기).
  // 프로덕션 빌드에선 실수로 mock이 켜지더라도 가드 우회 금지 — VITE_ALLOW_MOCK_BYPASS=true로 명시 허용 시만.
  if (isMockAuthBypassAllowed()) return true

  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return { name: 'login', query: { next: to.fullPath } }
  }
  if (to.meta.guestOnly && auth.isAuthenticated) {
    return { name: 'chat' }
  }
  return true
})

router.afterEach((to) => {
  const base = 'Room Planner'
  document.title = to.meta.title ? `${to.meta.title} · ${base}` : base
  // 라우트 전환 후 h1에 포커스 → 스크린리더가 새 페이지 제목을 읽음
  queueMicrotask(() => {
    const h1 = document.querySelector<HTMLElement>('h1[tabindex="-1"]')
    h1?.focus({ preventScroll: true })
  })
})
