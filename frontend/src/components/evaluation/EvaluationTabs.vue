<script setup lang="ts">
import type {
  EvaluationTabKey,
  FeedbackOut,
  RagQualityOnlineOut,
} from '@/types/evaluation'
import FeedbackTable from './FeedbackTable.vue'
import RagQualityPanel from './RagQualityPanel.vue'

const activeTab = defineModel<EvaluationTabKey>({ required: true })

defineProps<{
  feedbacks: FeedbackOut[]
  ragQuality: RagQualityOnlineOut[]
  isLoadingFeedbacks: boolean
  isLoadingRagQuality: boolean
}>()
</script>

<template>
  <v-tabs
    v-model="activeTab"
    color="primary"
    class="mb-4"
    aria-label="평가 탭"
  >
    <v-tab
      value="feedback"
      prepend-icon="mdi-thumbs-up-down-outline"
    >
      LLM 응답 피드백
    </v-tab>
    <v-tab
      value="rag-quality"
      prepend-icon="mdi-speedometer"
    >
      RAG 검색 품질
    </v-tab>
  </v-tabs>
  <v-window v-model="activeTab">
    <v-window-item value="feedback">
      <v-card border>
        <FeedbackTable
          :items="feedbacks"
          :loading="isLoadingFeedbacks"
        />
      </v-card>
    </v-window-item>
    <v-window-item value="rag-quality">
      <RagQualityPanel
        :items="ragQuality"
        :loading="isLoadingRagQuality"
      />
    </v-window-item>
  </v-window>
</template>
