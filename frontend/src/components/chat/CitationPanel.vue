<script setup lang="ts">
import { computed } from 'vue'
import { useDisplay } from 'vuetify'
import { useChatStore } from '@/stores/chat'
import { useUiStore } from '@/stores/ui'

const chat = useChatStore()
const ui = useUiStore()
const { smAndDown: isMobile } = useDisplay()

const citation = computed(() => {
  const focus = ui.citationFocus
  if (!focus) return null
  const msg = chat.currentMessages.find((m) => m.id === focus.messageId)
  if (!msg) return null
  return msg.citations.find((c) => c.marker === focus.marker) ?? null
})

function onUpdate(v: boolean): void {
  if (!v) ui.closeCitation()
}
</script>

<template>
  <v-navigation-drawer
    v-if="!isMobile"
    :model-value="ui.citationPanelOpen"
    location="right"
    temporary
    width="380"
    aria-label="인용 상세"
    @update:model-value="onUpdate"
  >
    <div class="pa-4">
      <div class="d-flex align-center justify-space-between mb-4">
        <h2 class="text-h6 ma-0">
          인용
        </h2>
        <v-btn
          icon="mdi-close"
          variant="text"
          size="small"
          aria-label="인용 패널 닫기"
          @click="ui.closeCitation()"
        />
      </div>
      <template v-if="citation">
        <v-chip
          class="mb-3"
          size="small"
          color="info"
          variant="tonal"
        >
          {{ citation.marker }}
        </v-chip>
        <div class="text-subtitle-1 font-weight-medium mb-1">
          {{ citation.document_title }}
        </div>
        <div
          v-if="citation.page"
          class="text-body-2 text-medium-emphasis mb-3"
        >
          페이지 {{ citation.page }}
        </div>
        <v-card
          variant="tonal"
          class="pa-3"
          border
        >
          <p class="text-body-2 ma-0">
            {{ citation.snippet }}
          </p>
        </v-card>
        <v-btn
          v-if="citation.chunk_id"
          variant="text"
          size="small"
          class="mt-3"
          prepend-icon="mdi-open-in-new"
          :to="`/rag-results?tab=chunk`"
        >
          RAG 결과에서 보기
        </v-btn>
      </template>
      <v-alert
        v-else
        type="info"
        variant="tonal"
      >
        인용 정보를 찾을 수 없습니다.
      </v-alert>
    </div>
  </v-navigation-drawer>

  <v-bottom-sheet
    v-else
    :model-value="ui.citationPanelOpen"
    @update:model-value="onUpdate"
  >
    <v-card
      class="pa-4"
      rounded="t-lg"
    >
      <div class="d-flex align-center justify-space-between mb-3">
        <v-chip
          v-if="citation"
          size="small"
          color="info"
          variant="tonal"
        >
          {{ citation.marker }}
        </v-chip>
        <v-btn
          icon="mdi-close"
          variant="text"
          size="small"
          aria-label="닫기"
          @click="ui.closeCitation()"
        />
      </div>
      <template v-if="citation">
        <div class="text-subtitle-1 font-weight-medium mb-1">
          {{ citation.document_title }}
        </div>
        <div
          v-if="citation.page"
          class="text-body-2 text-medium-emphasis mb-3"
        >
          페이지 {{ citation.page }}
        </div>
        <v-card
          variant="tonal"
          class="pa-3"
          border
        >
          <p class="text-body-2 ma-0">
            {{ citation.snippet }}
          </p>
        </v-card>
      </template>
    </v-card>
  </v-bottom-sheet>
</template>
