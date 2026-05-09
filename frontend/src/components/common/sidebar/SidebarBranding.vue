<script setup lang="ts">
import { useUiStore } from '@/stores/ui'

defineProps<{ isMobile: boolean }>()
const ui = useUiStore()
</script>

<template>
  <div class="d-flex align-center">
    <v-btn
      to="/chat"
      variant="text"
      height="56"
      class="text-subtitle-1 font-weight-bold text-none flex-grow-1 rounded-0"
      aria-label="홈으로 이동"
    >
      Room Planner(Demo)
    </v-btn>
    <v-btn
      v-if="isMobile"
      icon="mdi-close"
      variant="text"
      size="small"
      class="me-2"
      aria-label="메뉴 닫기"
      @click="ui.toggleMobileNav(false)"
    />
  </div>
</template>
