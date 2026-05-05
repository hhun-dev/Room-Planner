<script setup lang="ts">
import type { RagDocumentSummary, RagTabKey } from '@/types/rag'
import ChunkResultTable from './ChunkResultTable.vue'
import ParsingResultTable from './ParsingResultTable.vue'
import EmbeddingResultTable from './EmbeddingResultTable.vue'

const activeTab = defineModel<RagTabKey>({ required: true })

defineProps<{
  documents: RagDocumentSummary[]
  isLoading: boolean
}>()

defineEmits<{ select: [type: RagTabKey, id: number] }>()
</script>

<template>
  <v-tabs
    v-model="activeTab"
    color="primary"
    class="mb-4"
    aria-label="RAG 결과 탭"
  >
    <v-tab
      value="chunk"
      prepend-icon="mdi-scissors-cutting"
    >
      청킹
    </v-tab>
    <v-tab
      value="parsing"
      prepend-icon="mdi-file-document-outline"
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
    <v-window-item value="chunk">
      <v-card border>
        <ChunkResultTable
          :items="documents"
          :loading="isLoading"
          @select="(id: number) => $emit('select', 'chunk', id)"
        />
      </v-card>
    </v-window-item>
    <v-window-item value="parsing">
      <v-card border>
        <ParsingResultTable
          :items="documents"
          :loading="isLoading"
          @select="(id: number) => $emit('select', 'parsing', id)"
        />
      </v-card>
    </v-window-item>
    <v-window-item value="embedding">
      <v-card border>
        <EmbeddingResultTable
          :items="documents"
          :loading="isLoading"
          @select="(id: number) => $emit('select', 'embedding', id)"
        />
      </v-card>
    </v-window-item>
  </v-window>
</template>
