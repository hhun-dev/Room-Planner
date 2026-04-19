import { createApp } from 'vue'
import App from './App.vue'
import { vuetify } from './plugins/vuetify'
import { pinia } from './plugins/pinia'
import { router } from './router'
import { setUnauthorizedHandler } from './api/client'
import { useAuthStore } from './stores/auth'
import { useChatStore } from './stores/chat'

import 'vuetify/styles'
import '@mdi/font/css/materialdesignicons.css'
import './assets/styles/app.scss'

const app = createApp(App)
app.use(pinia)
app.use(router)
app.use(vuetify)

// 401 수신 시: 진행 중 스트리밍 중단 → 로그아웃 → /login?next=... 으로 즉시 이동.
// 동시 다중 401에도 멱등(logout·replace 반복 호출 안전).
setUnauthorizedHandler(() => {
  useChatStore().abortStreaming()
  useAuthStore().logout()
  const current = router.currentRoute.value
  if (current.name !== 'login') {
    router.replace({ name: 'login', query: { next: current.fullPath } }).catch(() => {})
  }
})

app.mount('#app')
