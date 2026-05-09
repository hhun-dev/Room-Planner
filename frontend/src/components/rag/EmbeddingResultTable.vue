<script setup lang="ts">
import { useRagStore } from '@/stores/rag'
import { formatNumber } from '@/utils/format'

const rag = useRagStore()

// 모든 문서의 임베딩 샘플을 평탄화한 row 단위 테이블. preview_vector 는 앞 16차원만 보여준다.
// width 는 한글 헤더 + 정렬 아이콘이 한 줄에 들어가도록 넉넉히 잡고, vector 는 남는 공간 사용.
const headers = [
  { title: '청크 ID', key: 'chunk_id', sortable: true, align: 'end' as const, width: 110 },
  { title: '차원', key: 'dim', sortable: true, align: 'end' as const, width: 90 },
  { title: '임베딩 값 (앞 16차원)', key: 'preview_vector' },
]

function formatVector(v: number[]): string {
  return `[${v.map((n) => n.toFixed(4)).join(', ')}, …]`
}
</script>

<template>
  <v-data-table
    :headers="headers"
    :items="rag.allEmbeddings"
    :loading="rag.isAnyLoading('embedding')"
    items-per-page="10"
    hover
  >
    <template #item.dim="{ value }">
      {{ formatNumber(value as number) }}
    </template>
    <template #item.preview_vector="{ value }">
      <!-- preview_vector 가 셀 폭을 넘으면 잘릴 수 있어, hover 시 전체 값을 tooltip 에 보여준다. -->
      <code class="text-caption">
        {{ formatVector(value as number[]) }}
        <v-tooltip
          activator="parent"
          location="top"
          max-width="600"
          open-delay="200"
        >
          <div class="tooltip-body tooltip-body--mono">{{ formatVector(value as number[]) }}</div>
        </v-tooltip>
      </code>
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
.tooltip-body--mono {
  font-family: monospace;
}
</style>
