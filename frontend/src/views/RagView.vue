<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useDocumentStore } from '@/stores/document'
import { useRagStore } from '@/stores/rag'
import { useUiStore } from '@/stores/ui'
import type { RagViewTab } from '@/types/rag'
import DocumentTable from '@/components/document/DocumentTable.vue'
import DocumentUploadDialog from '@/components/document/DocumentUploadDialog.vue'
import ChunkResultTable from '@/components/rag/ChunkResultTable.vue'
import ParsingResultTable from '@/components/rag/ParsingResultTable.vue'
import EmbeddingResultTable from '@/components/rag/EmbeddingResultTable.vue'

const auth = useAuthStore()
const doc = useDocumentStore()
const rag = useRagStore()
const ui = useUiStore()
const route = useRoute()
const router = useRouter()
const uploadOpen = ref(false)

function validTab(q: unknown): RagViewTab | null {
  if (q === 'documents' || q === 'chunk' || q === 'parsing' || q === 'embedding') return q
  return null
}

const activeTab = ref<RagViewTab>(validTab(route.query.tab) ?? 'documents')

// activeTab ↔ URL query 동기화. 양방향이지만 같은 값이면 replace 자체를 안 해
// 무한 루프는 발생하지 않는다.
watch(activeTab, async (v) => {
  if (route.query.tab === v) return
  await router.replace({ query: { ...route.query, tab: v } })
})
watch(
  () => route.query.tab,
  (q) => {
    const v = validTab(q)
    if (v && v !== activeTab.value) activeTab.value = v
  },
)

onMounted(async () => {
  // 1) 문서 + RAG 문서 메타를 동시 로드. 한쪽이 실패해도 다른 쪽은 보이도록 각자 catch.
  const metaTasks: Promise<void>[] = []
  if (doc.items.length === 0) {
    metaTasks.push(
      doc.fetchAll().catch((e) => {
        ui.pushToast({ message: e instanceof Error ? e.message : '문서 로드 실패', type: 'error' })
      }),
    )
  }
  if (rag.documents.length === 0) {
    metaTasks.push(
      rag.fetchDocuments().catch((e) => {
        ui.pushToast({ message: e instanceof Error ? e.message : 'RAG 결과 로드 실패', type: 'error' })
      }),
    )
  }
  await Promise.all(metaTasks)

  // 2) documents 가 채워진 뒤 청크/페이지/임베딩 데이터를 일괄 fetch 해 평탄화 테이블에 표시.
  //    fetchAll* 내부가 allSettled 라 한 문서 실패가 나머지를 막지 않는다.
  await Promise.all([
    rag.fetchAllChunks(),
    rag.fetchAllParsing(),
    rag.fetchAllEmbedding(),
  ])
})
</script>

<template>
  <h1
    class="sr-only"
    tabindex="-1"
  >
    RAG
  </h1>
  <v-container
    class="py-6"
    max-width="1400"
  >
    <div class="d-flex align-center justify-space-between flex-wrap ga-3 mb-6">
      <div>
        <h2 class="text-h4 font-weight-bold">
          RAG
        </h2>
        <p class="text-body-2 text-medium-emphasis mt-1 mb-0">
          문서 업로드 · 청킹 · 파싱 · 임베딩 결과 확인
        </p>
      </div>
      <!-- 업로드 버튼은 admin 전용. 문서 탭에서만 노출. -->
      <v-btn
        v-if="auth.isAdmin && activeTab === 'documents'"
        color="primary"
        prepend-icon="mdi-upload"
        @click="uploadOpen = true"
      >
        업로드
      </v-btn>
    </div>

    <v-tabs
      v-model="activeTab"
      color="primary"
      class="mb-4"
      aria-label="RAG 탭"
    >
      <v-tab
        value="documents"
        prepend-icon="mdi-file-document-outline"
      >
        문서
      </v-tab>
      <v-tab
        value="chunk"
        prepend-icon="mdi-scissors-cutting"
      >
        청킹
      </v-tab>
      <v-tab
        value="parsing"
        prepend-icon="mdi-text-recognition"
      >
        파싱
      </v-tab>
      <v-tab
        value="embedding"
        prepend-icon="mdi-vector-link"
      >
        임베딩
      </v-tab>
    </v-tabs>

    <v-window v-model="activeTab">
      <v-window-item value="documents">
        <v-card border>
          <DocumentTable
            :items="doc.items"
            :loading="doc.isLoading"
          />
        </v-card>
      </v-window-item>
      <v-window-item value="chunk">
        <v-card border>
          <ChunkResultTable />
        </v-card>
      </v-window-item>
      <v-window-item value="parsing">
        <v-card border>
          <ParsingResultTable />
        </v-card>
      </v-window-item>
      <v-window-item value="embedding">
        <v-card border>
          <EmbeddingResultTable />
        </v-card>
      </v-window-item>
    </v-window>
  </v-container>

  <DocumentUploadDialog
    v-if="auth.isAdmin"
    v-model="uploadOpen"
  />
</template>
