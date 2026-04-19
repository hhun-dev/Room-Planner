<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useDisplay } from 'vuetify'
import { useAuthStore } from '@/stores/auth'
import { DAILY_CALL_LIMIT } from '@/utils/constants'

const auth = useAuthStore()
const router = useRouter()
const { smAndDown: isMobile } = useDisplay()

const badgeLabel = computed(
  () => `오늘 호출 ${auth.dailyCallCount}회 / ${DAILY_CALL_LIMIT}회 중`,
)

function onLogout(): void {
  auth.logout()
  void router.replace({ name: 'login' })
}
</script>

<template>
  <div
    class="d-flex align-center ga-2"
    :aria-label="badgeLabel"
  >
    <span
      v-if="!isMobile && auth.user"
      class="text-body-2 text-medium-emphasis"
    >{{ auth.user.email }}</span>
    <v-chip
      v-if="auth.user && !isMobile"
      :color="auth.isAdmin ? 'warning' : 'secondary'"
      size="x-small"
      variant="tonal"
    >
      {{ auth.user.role }}
    </v-chip>
    <v-chip
      size="small"
      variant="outlined"
      :color="auth.remainingCalls === 0 ? 'error' : undefined"
    >
      {{ auth.dailyCallCount }}/{{ DAILY_CALL_LIMIT }}
    </v-chip>
    <v-menu offset="8">
      <template #activator="{ props: menuProps }">
        <v-btn
          icon="mdi-account-circle"
          variant="text"
          size="small"
          aria-label="사용자 메뉴"
          v-bind="menuProps"
        />
      </template>
      <v-list density="compact">
        <v-list-item
          prepend-icon="mdi-logout"
          title="로그아웃"
          @click="onLogout"
        />
      </v-list>
    </v-menu>
  </div>
</template>
