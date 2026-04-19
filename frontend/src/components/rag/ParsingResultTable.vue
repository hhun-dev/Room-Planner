<script setup lang="ts">
import type { ParsingRowOut } from '@/types/rag'
import { formatKoreanDate, formatNumber, truncate } from '@/utils/format'

defineProps<{ items: ParsingRowOut[]; loading: boolean }>()

const emit = defineEmits<{ select: [id: number] }>()

const headers = [
  { title: '문서', key: 'document_title', sortable: true },
  { title: '파서', key: 'parser_used', sortable: true },
  { title: '페이지', key: 'page_count', sortable: true, align: 'end' as const },
  { title: '표', key: 'table_count', sortable: true, align: 'end' as const },
  { title: '경고', key: 'warning_count', sortable: true, align: 'end' as const },
  { title: '소요 (ms)', key: 'duration_ms', sortable: true, align: 'end' as const },
  { title: '일자', key: 'created_at', sortable: true },
]

function onRowClick(_e: unknown, ctx: { item: ParsingRowOut }): void {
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
    <template #item.parser_used="{ value }">
      <v-chip
        size="x-small"
        variant="outlined"
      >
        {{ value }}
      </v-chip>
    </template>
    <template #item.warning_count="{ value }">
      <v-chip
        v-if="(value as number) > 0"
        size="x-small"
        color="warning"
        variant="tonal"
      >
        {{ value }}
      </v-chip>
      <span
        v-else
        class="text-medium-emphasis"
      >0</span>
    </template>
    <template #item.duration_ms="{ value }">
      {{ formatNumber(value as number) }}
    </template>
    <template #item.created_at="{ value }">
      <span class="text-caption">{{ formatKoreanDate(value as string) }}</span>
    </template>
  </v-data-table>
</template>
