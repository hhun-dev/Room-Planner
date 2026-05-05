<script setup lang="ts">
import { computed } from 'vue'
import { useRagStore } from '@/stores/rag'
import type { DetailPayload } from '@/types/rag'

const rag = useRagStore()

const title = computed<string>(() => {
  const p = rag.detailPayload as DetailPayload | null
  if (!p) return '상세'
  if (p.type === 'chunk') return `청킹 상세 · 문서 #${p.documentId}`
  if (p.type === 'parsing') return `파싱 상세 · 문서 #${p.documentId}`
  return `임베딩 상세 · 문서 #${p.documentId}`
})

function onUpdate(v: boolean): void {
  if (!v) rag.closeDetail()
}
</script>

<template>
  <v-navigation-drawer
    :model-value="rag.detailOpen"
    location="right"
    temporary
    width="480"
    aria-label="RAG 결과 상세"
    @update:model-value="onUpdate"
  >
    <div class="pa-4">
      <div class="d-flex align-center justify-space-between mb-4">
        <h2 class="text-h6 ma-0">
          {{ title }}
        </h2>
        <v-btn
          icon="mdi-close"
          variant="text"
          size="small"
          aria-label="닫기"
          @click="rag.closeDetail()"
        />
      </div>

      <div
        v-if="rag.detailLoading"
        class="d-flex justify-center py-8"
      >
        <v-progress-circular indeterminate />
      </div>

      <template v-else-if="rag.detailPayload">
        <template v-if="rag.detailPayload.type === 'chunk'">
          <v-alert
            v-if="rag.detailPayload.data.chunks.length === 0"
            type="info"
            variant="tonal"
            density="compact"
          >
            청킹된 데이터가 없습니다.
          </v-alert>
          <v-card
            v-for="c in rag.detailPayload.data.chunks"
            :key="c.id"
            class="mb-3 pa-3"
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

        <template v-else-if="rag.detailPayload.type === 'parsing'">
          <v-alert
            v-if="rag.detailPayload.data.pages.length === 0"
            type="info"
            variant="tonal"
            density="compact"
          >
            파싱된 페이지가 없습니다.
          </v-alert>
          <v-card
            v-for="p in rag.detailPayload.data.pages"
            :key="p.page_number"
            class="mb-3 pa-3"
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

        <template v-else>
          <v-alert
            v-if="rag.detailPayload.data.samples.length === 0"
            type="info"
            variant="tonal"
            density="compact"
          >
            임베딩 샘플이 없습니다.
          </v-alert>
          <template v-else>
            <p class="text-body-2 text-medium-emphasis mb-3">
              앞 8차원만 미리보기 (실제 차원: {{ rag.detailPayload.data.samples[0]?.dim ?? 1536 }})
            </p>
            <v-card
              v-for="s in rag.detailPayload.data.samples"
              :key="s.chunk_id"
              class="mb-2 pa-3"
              variant="tonal"
              border
            >
              <div class="d-flex align-center mb-2">
                <v-chip
                  size="x-small"
                  variant="outlined"
                >
                  chunk {{ s.chunk_id }}
                </v-chip>
              </div>
              <code class="text-caption text-pre d-block">[{{ s.preview_vector.join(', ') }}, …]</code>
            </v-card>
          </template>
        </template>
      </template>
    </div>
  </v-navigation-drawer>
</template>

<style scoped>
.text-pre {
  white-space: pre-wrap;
  word-break: break-word;
}
</style>
