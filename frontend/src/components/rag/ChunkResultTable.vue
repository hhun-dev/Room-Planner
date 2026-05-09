<script setup lang="ts">
import { useRagStore } from '@/stores/rag'
import { formatNumber, truncate } from '@/utils/format'

const rag = useRagStore()

// 모든 문서의 chunk 를 평탄화한 row 단위 테이블. 외래 식별자(문서 ID) 가 같이 보인다.
// width 는 한글 헤더 + 정렬 아이콘이 한 줄에 들어가도록 넉넉히 잡고, 본문은 남는 공간을 모두 사용.
const headers = [
  { title: '청크 ID', key: 'id', sortable: true, align: 'end' as const, width: 110 },
  { title: '문서 ID', key: 'document_id', sortable: true, align: 'end' as const, width: 110 },
  { title: '인덱스', key: 'chunk_index', sortable: true, align: 'end' as const, width: 100 },
  { title: '페이지', key: 'page_number', sortable: true, align: 'end' as const, width: 100 },
  { title: '토큰', key: 'token_count', sortable: true, align: 'end' as const, width: 90 },
  { title: '내용', key: 'content' },
]
</script>

<template>
  <v-data-table
    :headers="headers"
    :items="rag.allChunks"
    :loading="rag.isAnyLoading('chunk')"
    items-per-page="10"
    hover
  >
    <template #item.page_number="{ value }">
      <span v-if="value !== null">{{ formatNumber(value as number) }}</span>
      <span
        v-else
        class="text-medium-emphasis"
      >—</span>
    </template>
    <template #item.token_count="{ value }">
      {{ formatNumber(value as number) }}
    </template>
    <template #item.content="{ value }">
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
