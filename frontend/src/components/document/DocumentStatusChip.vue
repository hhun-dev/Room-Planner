<script setup lang="ts">
import { computed } from 'vue'
import type { DocumentStatus } from '@/types/document'

const props = defineProps<{ status: DocumentStatus }>()

const STATUS_META: Record<DocumentStatus, { color: string; icon: string; label: string }> = {
  ready: { color: 'success', icon: 'mdi-check-circle', label: '준비됨' },
  processing: { color: 'info', icon: 'mdi-progress-clock', label: '처리 중' },
  pending: { color: 'warning', icon: 'mdi-clock-outline', label: '대기 중' },
  failed: { color: 'error', icon: 'mdi-alert-circle', label: '실패' },
}

const meta = computed(() => STATUS_META[props.status])
</script>

<template>
  <v-chip
    :color="meta.color"
    :prepend-icon="meta.icon"
    size="small"
    variant="tonal"
  >
    {{ meta.label }}
  </v-chip>
</template>
