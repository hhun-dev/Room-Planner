<script setup lang="ts">
import type { DocumentOut } from '@/types/document'
import { formatBytes, formatKoreanDate, truncate } from '@/utils/format'
import DocumentStatusChip from './DocumentStatusChip.vue'

defineProps<{
  items: DocumentOut[]
  loading: boolean
}>()

defineEmits<{ remove: [id: number] }>()

const headers = [
  { title: '제목', key: 'title', sortable: true },
  { title: '파일 크기', key: 'file_size', sortable: true, align: 'end' as const },
  { title: '파서', key: 'parser_used', sortable: true },
  { title: '페이지', key: 'page_count', sortable: true, align: 'end' as const },
  { title: '청크', key: 'chunk_count', sortable: true, align: 'end' as const },
  { title: '상태', key: 'status', sortable: true },
  { title: '업로드', key: 'created_at', sortable: true },
  { title: '', key: 'actions', sortable: false, align: 'end' as const },
]
</script>

<template>
  <v-data-table
    :headers="headers"
    :items="items"
    :loading="loading"
    items-per-page="10"
    class="documents-table"
    hover
  >
    <template #item.title="{ item }">
      <div class="d-flex flex-column py-2">
        <span class="font-weight-medium">{{ truncate(item.title, 40) }}</span>
        <span class="text-caption text-medium-emphasis">{{ truncate(item.filename, 50) }}</span>
      </div>
    </template>
    <template #item.file_size="{ value }">
      {{ formatBytes(value as number) }}
    </template>
    <template #item.parser_used="{ value }">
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
      <span v-if="value !== null">{{ value }}</span>
      <span
        v-else
        class="text-medium-emphasis"
      >—</span>
    </template>
    <template #item.chunk_count="{ value }">
      <span v-if="value !== null">{{ value }}</span>
      <span
        v-else
        class="text-medium-emphasis"
      >—</span>
    </template>
    <template #item.status="{ item }">
      <div class="d-inline-flex">
        <DocumentStatusChip :status="item.status" />
        <v-tooltip
          v-if="item.error_message"
          activator="parent"
          location="top"
        >
          {{ item.error_message }}
        </v-tooltip>
      </div>
    </template>
    <template #item.created_at="{ value }">
      <span class="text-caption">{{ formatKoreanDate(value as string) }}</span>
    </template>
    <template #item.actions="{ item }">
      <v-btn
        icon="mdi-delete-outline"
        variant="text"
        size="small"
        :aria-label="`${item.title} 삭제`"
        @click="$emit('remove', item.id)"
      />
    </template>
  </v-data-table>
</template>
