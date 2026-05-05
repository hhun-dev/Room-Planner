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
  { title: '파서', key: 'used_parser', sortable: true },
  { title: '페이지', key: 'page_count', sortable: true, align: 'end' as const },
  { title: '표', key: 'table_count', sortable: true, align: 'end' as const },
  { title: '일자', key: 'created_at', sortable: true },
  { title: '', key: 'data-table-expand' },
]

watch(expanded, (ids, prev) => {
  const prevSet = new Set(prev)
  for (const idStr of ids) {
    if (prevSet.has(idStr)) continue
    const id = Number(idStr)
    if (!Number.isFinite(id)) continue
    // watch 콜백은 동기. 실패는 toast 로 알리고 cache 에는 안 올라간다.
    void rag.ensureParsing(id).catch((e) => {
      ui.pushToast({ message: e instanceof Error ? e.message : '파싱 로드 실패', type: 'error' })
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

    <template #expanded-row="{ item, columns }">
      <tr>
        <td
          :colspan="columns.length"
          class="pa-4"
        >
          <div
            v-if="rag.isLoadingDoc('parsing', item.document_id)"
            class="d-flex justify-center py-4"
          >
            <v-progress-circular indeterminate />
          </div>
          <v-alert
            v-else-if="(rag.parsingCache.get(item.document_id)?.pages.length ?? 0) === 0"
            type="info"
            variant="tonal"
            density="compact"
          >
            파싱된 페이지가 없습니다.
          </v-alert>
          <template v-else>
            <v-card
              v-for="p in rag.parsingCache.get(item.document_id)?.pages ?? []"
              :key="p.page_number"
              class="mb-2 pa-3"
              variant="tonal"
              border
            >
              <div class="d-flex align-center justify-space-between mb-2 flex-wrap ga-1">
                <v-chip
                  size="x-small"
                  variant="outlined"
                >
                  p.{{ p.page_number }}
                </v-chip>
                <div class="d-flex ga-1 flex-wrap">
                  <v-chip
                    v-if="p.table_count > 0"
                    size="x-small"
                    color="info"
                    variant="tonal"
                  >
                    표 {{ p.table_count }}
                  </v-chip>
                  <v-chip
                    v-if="p.has_ocr"
                    size="x-small"
                    color="warning"
                    variant="tonal"
                  >
                    OCR
                  </v-chip>
                </div>
              </div>
              <p class="text-body-2 ma-0 text-pre">
                {{ p.extracted_text }}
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
