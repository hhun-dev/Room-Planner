<script setup lang="ts">
import type { ChunkRowOut } from '@/types/rag'
import { formatKoreanDate, formatNumber, truncate } from '@/utils/format'

defineProps<{ items: ChunkRowOut[]; loading: boolean }>()

const emit = defineEmits<{ select: [id: number] }>()

const headers = [
  { title: '문서', key: 'document_title', sortable: true },
  { title: '청크 수', key: 'chunk_count', sortable: true, align: 'end' as const },
  { title: '평균 토큰', key: 'avg_tokens', sortable: true, align: 'end' as const },
  { title: '총 토큰', key: 'total_tokens', sortable: true, align: 'end' as const },
  { title: '소요 (ms)', key: 'duration_ms', sortable: true, align: 'end' as const },
  { title: '일자', key: 'created_at', sortable: true },
]

function onRowClick(_e: unknown, ctx: { item: ChunkRowOut }): void {
  emit('select', ctx.item.document_id)
}
</script>

<template>
  <v-data-table
    :headers="headers"
    :items="items"
    :loading="loading"
    items-per-page="10"
    hover
    @click:row="onRowClick"
  >
    <template #item.document_title="{ value }">
      <span class="font-weight-medium">{{ truncate(value as string, 50) }}</span>
    </template>
    <template #item.chunk_count="{ value }">
      {{ formatNumber(value as number) }}
    </template>
    <template #item.avg_tokens="{ value }">
      {{ formatNumber(value as number) }}
    </template>
    <template #item.total_tokens="{ value }">
      {{ formatNumber(value as number) }}
    </template>
    <template #item.duration_ms="{ value }">
      {{ formatNumber(value as number) }}
    </template>
    <template #item.created_at="{ value }">
      <span class="text-caption">{{ formatKoreanDate(value as string) }}</span>
    </template>
  </v-data-table>
</template>
