<script setup lang="ts">
import type {
  ChunkRowOut,
  EmbeddingRowOut,
  ParsingRowOut,
  RagTabKey,
} from '@/types/rag'
import ChunkResultTable from './ChunkResultTable.vue'
import ParsingResultTable from './ParsingResultTable.vue'
import EmbeddingResultTable from './EmbeddingResultTable.vue'

const activeTab = defineModel<RagTabKey>({ required: true })

defineProps<{
  chunks: ChunkRowOut[]
  parsings: ParsingRowOut[]
  embeddings: EmbeddingRowOut[]
  isLoading: Record<RagTabKey, boolean>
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
          :items="chunks"
          :loading="isLoading.chunk"
          @select="(id: number) => $emit('select', 'chunk', id)"
        />
      </v-card>
    </v-window-item>
    <v-window-item value="parsing">
      <v-card border>
        <ParsingResultTable
          :items="parsings"
          :loading="isLoading.parsing"
          @select="(id: number) => $emit('select', 'parsing', id)"
        />
      </v-card>
    </v-window-item>
    <v-window-item value="embedding">
      <v-card border>
        <EmbeddingResultTable
          :items="embeddings"
          :loading="isLoading.embedding"
          @select="(id: number) => $emit('select', 'embedding', id)"
        />
      </v-card>
    </v-window-item>
  </v-window>
</template>
