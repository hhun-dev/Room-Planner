<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { DAILY_CALL_LIMIT } from '@/utils/constants'

const auth = useAuthStore()
const router = useRouter()

function onLogout(): void {
  auth.logout()
  void router.replace({ name: 'login' })
}
</script>

<template>
  <div class="d-flex align-center justify-space-between pa-3">
    <div class="d-flex flex-column min-w-0">
      <span class="text-body-2 text-truncate">
        {{ auth.user?.email ?? '—' }}
      </span>
      <span class="text-caption text-medium-emphasis">
        {{ auth.dailyCallCount }}/{{ DAILY_CALL_LIMIT }} · {{ auth.user?.role ?? 'guest' }}
      </span>
    </div>
    <v-btn
      icon="mdi-logout"
      variant="text"
      size="small"
      aria-label="로그아웃"
      @click="onLogout"
    />
  </div>
</template>

<style scoped>
.min-w-0 {
  min-width: 0;
  max-width: 180px;
}
</style>
