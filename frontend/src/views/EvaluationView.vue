<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useEvaluationStore } from '@/stores/evaluation'
import { useUiStore } from '@/stores/ui'
import type { EvaluationTabKey } from '@/types/evaluation'
import EvaluationTabs from '@/components/evaluation/EvaluationTabs.vue'

const evalStore = useEvaluationStore()
const route = useRoute()
const router = useRouter()
const ui = useUiStore()

function validTab(q: unknown): EvaluationTabKey | null {
  return q === 'feedback' || q === 'rag-quality' ? q : null
}

const activeTab = ref<EvaluationTabKey>(validTab(route.query.tab) ?? 'feedback')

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
    await Promise.all([evalStore.fetchFeedbacks(), evalStore.fetchRagQuality()])
  } catch (e) {
    ui.pushToast({ message: e instanceof Error ? e.message : '평가 로드 실패', type: 'error' })
  }
})
</script>

<template>
  <v-container
    class="py-6"
    max-width="1400"
  >
    <h1
      class="sr-only"
      tabindex="-1"
    >
      평가
    </h1>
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
        평가
      </h2>
      <p class="text-body-2 text-medium-emphasis mt-1 mb-0">
        LLM 응답 피드백(👍/👎) · RAG 검색 품질 online signal (유사도 · rerank · 지연)
      </p>
    </div>
    <EvaluationTabs
      v-model="activeTab"
      :feedbacks="evalStore.feedbacks"
      :rag-quality="evalStore.ragQuality"
      :is-loading-feedbacks="evalStore.isLoadingFeedbacks"
      :is-loading-rag-quality="evalStore.isLoadingRagQuality"
    />
  </v-container>
</template>
