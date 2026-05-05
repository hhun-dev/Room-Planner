<script setup lang="ts">
import type { RagDocumentSummary } from '@/types/rag'
import { formatKoreanDate, formatNumber, truncate } from '@/utils/format'

defineProps<{ items: RagDocumentSummary[]; loading: boolean }>()

const emit = defineEmits<{ select: [id: number] }>()

const headers = [
  { title: '문서', key: 'document_title', sortable: true },
  { title: '파서', key: 'used_parser', sortable: true },
  { title: '페이지', key: 'page_count', sortable: true, align: 'end' as const },
  { title: '표', key: 'table_count', sortable: true, align: 'end' as const },
  { title: '일자', key: 'created_at', sortable: true },
]

function onRowClick(_e: unknown, ctx: { item: RagDocumentSummary }): void {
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
    <template #item.used_parser="{ value }">
      <v-chip
        v-if="value"
        size="x-small"
        variant="outlined"
      >
        {{ value }}
      </v-chip>
      <span
        v-else
        class="text-medium-emphasis"
      >—</span>
    </template>
    <template #item.page_count="{ value }">
      <span v-if="value !== null">{{ formatNumber(value as number) }}</span>
      <span
        v-else
        class="text-medium-emphasis"
      >—</span>
    </template>
    <template #item.table_count="{ value }">
      {{ formatNumber(value as number) }}
    </template>
    <template #item.created_at="{ value }">
      <span class="text-caption">{{ formatKoreanDate(value as string) }}</span>
    </template>
  </v-data-table>
</template>
