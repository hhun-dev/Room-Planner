<script setup lang="ts">
import type { EmbeddingRowOut } from '@/types/rag'
import { formatKoreanDate, formatNumber, truncate } from '@/utils/format'

defineProps<{ items: EmbeddingRowOut[]; loading: boolean }>()

const emit = defineEmits<{ select: [id: number] }>()

const headers = [
  { title: '문서', key: 'document_title', sortable: true },
  { title: '청크 수', key: 'chunk_count', sortable: true, align: 'end' as const },
  { title: '토큰', key: 'tokens_embedded', sortable: true, align: 'end' as const },
  { title: '모델', key: 'model', sortable: true },
  { title: '비용 (USD)', key: 'cost_usd', sortable: true, align: 'end' as const },
  { title: '소요 (ms)', key: 'duration_ms', sortable: true, align: 'end' as const },
  { title: '일자', key: 'created_at', sortable: true },
]

function onRowClick(_e: unknown, ctx: { item: EmbeddingRowOut }): void {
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
    <template #item.tokens_embedded="{ value }">
      {{ formatNumber(value as number) }}
    </template>
    <template #item.model="{ value }">
      <v-chip
        size="x-small"
        variant="outlined"
      >
        {{ value }}
      </v-chip>
    </template>
    <template #item.cost_usd="{ value }">
      ${{ (value as number).toFixed(5) }}
    </template>
    <template #item.duration_ms="{ value }">
      {{ formatNumber(value as number) }}
    </template>
    <template #item.created_at="{ value }">
      <span class="text-caption">{{ formatKoreanDate(value as string) }}</span>
    </template>
  </v-data-table>
</template>
