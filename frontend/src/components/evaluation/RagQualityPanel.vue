<script setup lang="ts">
import { computed } from 'vue'
import type { RagQualityOnlineOut } from '@/types/evaluation'
import { formatKoreanDate, truncate } from '@/utils/format'

const props = defineProps<{ items: RagQualityOnlineOut[]; loading: boolean }>()

const avgSim = computed(() => {
  if (props.items.length === 0) return 0
  return props.items.reduce((s, x) => s + x.top_similarity, 0) / props.items.length
})
const avgRerank = computed(() => {
  if (props.items.length === 0) return 0
  return props.items.reduce((s, x) => s + x.top_rerank_score, 0) / props.items.length
})
const avgLatency = computed(() => {
  if (props.items.length === 0) return 0
  return Math.round(props.items.reduce((s, x) => s + x.latency_ms, 0) / props.items.length)
})

const headers = [
  { title: '질의', key: 'query', sortable: false },
  { title: '유사도 top', key: 'top_similarity', sortable: true, align: 'end' as const },
  { title: 'Rerank top', key: 'top_rerank_score', sortable: true, align: 'end' as const },
  { title: '지연 (ms)', key: 'latency_ms', sortable: true, align: 'end' as const },
  { title: '피드백', key: 'linked_feedback', sortable: true },
  { title: '일자', key: 'created_at', sortable: true },
]
</script>

<template>
  <div>
    <v-row class="mb-4">
      <v-col
        cols="12"
        sm="4"
      >
        <v-card
          variant="tonal"
          border
          class="pa-4"
        >
          <div class="text-caption text-medium-emphasis mb-1">
            평균 top-1 유사도
          </div>
          <div class="text-h4 font-weight-bold">
            {{ avgSim.toFixed(3) }}
          </div>
        </v-card>
      </v-col>
      <v-col
        cols="12"
        sm="4"
      >
        <v-card
          variant="tonal"
          border
          class="pa-4"
        >
          <div class="text-caption text-medium-emphasis mb-1">
            평균 top-1 rerank
          </div>
          <div class="text-h4 font-weight-bold">
            {{ avgRerank.toFixed(3) }}
          </div>
        </v-card>
      </v-col>
      <v-col
        cols="12"
        sm="4"
      >
        <v-card
          variant="tonal"
          border
          class="pa-4"
        >
          <div class="text-caption text-medium-emphasis mb-1">
            평균 지연
          </div>
          <div class="text-h4 font-weight-bold">
            {{ avgLatency }}<span class="text-body-1 ml-1 text-medium-emphasis">ms</span>
          </div>
        </v-card>
      </v-col>
    </v-row>

    <v-card border>
      <v-data-table
        :headers="headers"
        :items="items"
        :loading="loading"
        items-per-page="10"
        hover
      >
        <template #item.query="{ value }">
          <span class="text-body-2">{{ truncate(value as string, 60) }}</span>
        </template>
        <template #item.top_similarity="{ value }">
          {{ (value as number).toFixed(3) }}
        </template>
        <template #item.top_rerank_score="{ value }">
          {{ (value as number).toFixed(3) }}
        </template>
        <template #item.linked_feedback="{ value }">
          <v-icon
            v-if="value === 'up'"
            color="success"
            size="small"
            aria-label="좋음"
          >
            mdi-thumb-up
          </v-icon>
          <v-icon
            v-else-if="value === 'down'"
            color="error"
            size="small"
            aria-label="아쉬움"
          >
            mdi-thumb-down
          </v-icon>
          <span
            v-else
            class="text-medium-emphasis"
          >—</span>
        </template>
        <template #item.created_at="{ value }">
          <span class="text-caption">{{ formatKoreanDate(value as string) }}</span>
        </template>
      </v-data-table>
    </v-card>
  </div>
</template>
