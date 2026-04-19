<script setup lang="ts">
import type { FeedbackOut } from '@/types/evaluation'
import { formatKoreanDate, truncate } from '@/utils/format'

defineProps<{ items: FeedbackOut[]; loading: boolean }>()

const headers = [
  { title: '평가', key: 'verdict', sortable: true },
  { title: '세션', key: 'session_id', sortable: true, align: 'end' as const },
  { title: '메시지', key: 'message_id', sortable: true, align: 'end' as const },
  { title: '사용자', key: 'user_email', sortable: true },
  { title: '메모', key: 'note', sortable: false },
  { title: '일자', key: 'created_at', sortable: true },
]
</script>

<template>
  <v-data-table
    :headers="headers"
    :items="items"
    :loading="loading"
    items-per-page="10"
    hover
  >
    <template #item.verdict="{ value }">
      <v-chip
        :color="value === 'up' ? 'success' : 'error'"
        :prepend-icon="value === 'up' ? 'mdi-thumb-up' : 'mdi-thumb-down'"
        size="small"
        variant="tonal"
      >
        {{ value === 'up' ? '좋음' : '아쉬움' }}
      </v-chip>
    </template>
    <template #item.note="{ value }">
      <span
        v-if="value"
        class="text-body-2"
      >{{ truncate(value as string, 40) }}</span>
      <span
        v-else
        class="text-medium-emphasis"
      >—</span>
    </template>
    <template #item.created_at="{ value }">
      <span class="text-caption">{{ formatKoreanDate(value as string) }}</span>
    </template>
  </v-data-table>
</template>
