<script setup lang="ts">
import { useRagStore } from '@/stores/rag'
import { formatNumber, truncate } from '@/utils/format'

const rag = useRagStore()

// 모든 문서의 파싱 페이지를 평탄화한 row 단위 테이블.
// width 는 한글 헤더 + 정렬 아이콘이 한 줄에 들어가도록 넉넉히 잡고, 추출 텍스트는 남는 공간 사용.
const headers = [
  { title: '문서 ID', key: 'document_id', sortable: true, align: 'end' as const, width: 110 },
  { title: '페이지', key: 'page_number', sortable: true, align: 'end' as const, width: 100 },
  { title: '문자 수', key: 'char_count', sortable: true, align: 'end' as const, width: 110 },
  { title: '표', key: 'table_count', sortable: true, align: 'end' as const, width: 80 },
  { title: 'OCR', key: 'has_ocr', sortable: true, width: 100 },
  { title: '추출 텍스트', key: 'extracted_text' },
]
</script>

<template>
  <v-data-table
    :headers="headers"
    :items="rag.allPages"
    :loading="rag.isAnyLoading('parsing')"
    items-per-page="10"
    hover
  >
    <template #item.char_count="{ value }">
      {{ formatNumber(value as number) }}
    </template>
    <template #item.table_count="{ value }">
      {{ formatNumber(value as number) }}
    </template>
    <template #item.has_ocr="{ value }">
      <v-chip
        v-if="value"
        size="x-small"
        color="warning"
        variant="tonal"
      >
        OCR
      </v-chip>
      <span
        v-else
        class="text-medium-emphasis"
      >—</span>
    </template>
    <template #item.extracted_text="{ value }">
      <!-- 짧게 잘라 보여주고, 마우스 hover 시 v-tooltip 으로 전체 본문 노출. -->
      <span class="text-body-2">
        {{ truncate(value as string, 120) }}
        <v-tooltip
          activator="parent"
          location="top"
          max-width="600"
          open-delay="200"
        >
          <div class="tooltip-body">{{ value }}</div>
        </v-tooltip>
      </span>
    </template>
  </v-data-table>
</template>

<style scoped>
/* 한글 헤더가 좁은 width 안에서 두 줄로 wrap 되지 않도록 한 줄로 고정. */
:deep(.v-data-table__th) {
  white-space: nowrap;
}
.tooltip-body {
  white-space: pre-wrap;
  word-break: break-word;
}
</style>
