<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRagStore } from '@/stores/rag'
import { useUiStore } from '@/stores/ui'
import type { RagDocumentSummary } from '@/types/rag'
import { formatKoreanDate, formatNumber, truncate } from '@/utils/format'

defineProps<{ items: RagDocumentSummary[]; loading: boolean }>()

const rag = useRagStore()
const ui = useUiStore()
// Vuetify v-data-table 의 expanded 는 item-value(=document_id) 를 string 화해서 보관한다.
const expanded = ref<string[]>([])

const headers = [
  { title: '문서', key: 'document_title', sortable: true },
  { title: '청크 수', key: 'chunk_count', sortable: true, align: 'end' as const },
  { title: '평균 토큰', key: 'avg_tokens', sortable: true, align: 'end' as const },
  { title: '총 토큰', key: 'total_tokens', sortable: true, align: 'end' as const },
  { title: '일자', key: 'created_at', sortable: true },
  { title: '', key: 'data-table-expand' },
]

// 새로 펼쳐진 행만 lazy fetch. ensureChunks 가 캐시 hit 면 즉시 반환.
watch(expanded, (ids, prev) => {
  const prevSet = new Set(prev)
  for (const idStr of ids) {
    if (prevSet.has(idStr)) continue
    const id = Number(idStr)
    if (!Number.isFinite(id)) continue
    // watch 콜백은 동기. 실패는 toast 로 알리고 cache 에는 안 올라간다.
    void rag.ensureChunks(id).catch((e) => {
      ui.pushToast({ message: e instanceof Error ? e.message : '청크 로드 실패', type: 'error' })
    })
  }
})
</script>

<template>
  <v-data-table
    v-model:expanded="expanded"
    :headers="headers"
    :items="items"
    :loading="loading"
    items-per-page="10"
    item-value="document_id"
    show-expand
    hover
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
    <template #item.created_at="{ value }">
      <span class="text-caption">{{ formatKoreanDate(value as string) }}</span>
    </template>

    <template #expanded-row="{ item, columns }">
      <tr>
        <td
          :colspan="columns.length"
          class="pa-4"
        >
          <div
            v-if="rag.isLoadingDoc('chunk', item.document_id)"
            class="d-flex justify-center py-4"
          >
            <v-progress-circular indeterminate />
          </div>
          <v-alert
            v-else-if="(rag.chunkCache.get(item.document_id)?.chunks.length ?? 0) === 0"
            type="info"
            variant="tonal"
            density="compact"
          >
            청킹된 데이터가 없습니다.
          </v-alert>
          <template v-else>
            <v-card
              v-for="c in rag.chunkCache.get(item.document_id)?.chunks ?? []"
              :key="c.id"
              class="mb-2 pa-3"
              variant="tonal"
              border
            >
              <div class="d-flex align-center justify-space-between mb-2">
                <v-chip
                  size="x-small"
                  variant="outlined"
                >
                  #{{ c.chunk_index }}
                </v-chip>
                <span class="text-caption text-medium-emphasis">
                  p.{{ c.page_number ?? '—' }} · {{ c.token_count }} tok
                </span>
              </div>
              <p class="text-body-2 ma-0 text-pre">
                {{ c.content }}
              </p>
            </v-card>
          </template>
        </td>
      </tr>
    </template>
  </v-data-table>
</template>

<style scoped>
.text-pre {
  white-space: pre-wrap;
  word-break: break-word;
}
</style>
