<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useRagStore } from '@/stores/rag'
import { useUiStore } from '@/stores/ui'
import type { RagTabKey } from '@/types/rag'
import RagResultTabs from '@/components/rag/RagResultTabs.vue'
import RagDetailDrawer from '@/components/rag/RagDetailDrawer.vue'

const rag = useRagStore()
const route = useRoute()
const router = useRouter()
const ui = useUiStore()

function validTab(q: unknown): RagTabKey | null {
  return q === 'chunk' || q === 'parsing' || q === 'embedding' ? q : null
}

const activeTab = ref<RagTabKey>(validTab(route.query.tab) ?? 'chunk')

watch(activeTab, async (v) => {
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
  try {
    await Promise.all([rag.fetchChunks(), rag.fetchParsings(), rag.fetchEmbeddings()])
  } catch (e) {
    ui.pushToast({ message: e instanceof Error ? e.message : 'RAG 결과 로드 실패', type: 'error' })
  }
})

async function onSelect(type: RagTabKey, id: number): Promise<void> {
  try {
    await rag.openDetail(type, id)
  } catch (e) {
    ui.pushToast({ message: e instanceof Error ? e.message : '상세 로드 실패', type: 'error' })
  }
}
</script>

<template>
  <h1
    class="sr-only"
    tabindex="-1"
  >
    RAG 결과 관리
  </h1>
  <v-container
    class="py-6"
    max-width="1400"
  >
    <v-alert
      type="warning"
      density="compact"
      icon="mdi-flask-outline"
      class="mb-4"
    >
      이 페이지는 백엔드 미구현 상태이며 Mock 데이터로 동작합니다.
    </v-alert>
    <div class="mb-6">
      <h2 class="text-h4 font-weight-bold">
        RAG 결과 관리
      </h2>
      <p class="text-body-2 text-medium-emphasis mt-1 mb-0">
        청킹 · 파싱 · 임베딩 단계별 요약 지표 + 행 클릭 시 상세 Drawer
      </p>
    </div>
    <RagResultTabs
      v-model="activeTab"
      :chunks="rag.chunks"
      :parsings="rag.parsings"
      :embeddings="rag.embeddings"
      :is-loading="rag.isLoading"
      @select="onSelect"
    />
  </v-container>
  <RagDetailDrawer />
</template>
