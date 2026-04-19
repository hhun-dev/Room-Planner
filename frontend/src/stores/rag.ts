import { defineStore } from 'pinia'
import { ref } from 'vue'
import type {
  ChunkRowOut,
  DetailPayload,
  EmbeddingRowOut,
  ParsingRowOut,
  RagTabKey,
} from '@/types/rag'
import { ragApi } from '@/api/rag'

export const useRagStore = defineStore('rag', () => {
  const chunks = ref<ChunkRowOut[]>([])
  const parsings = ref<ParsingRowOut[]>([])
  const embeddings = ref<EmbeddingRowOut[]>([])
  const isLoading = ref<Record<RagTabKey, boolean>>({ chunk: false, parsing: false, embedding: false })
  const detailOpen = ref(false)
  const detailLoading = ref(false)
  const detailPayload = ref<DetailPayload | null>(null)

  async function fetchChunks(): Promise<void> {
    isLoading.value.chunk = true
    try {
      const res = await ragApi.listChunks()
      chunks.value = res.items
    } finally {
      isLoading.value.chunk = false
    }
  }

  async function fetchParsings(): Promise<void> {
    isLoading.value.parsing = true
    try {
      const res = await ragApi.listParsings()
      parsings.value = res.items
    } finally {
      isLoading.value.parsing = false
    }
  }

  async function fetchEmbeddings(): Promise<void> {
    isLoading.value.embedding = true
    try {
      const res = await ragApi.listEmbeddings()
      embeddings.value = res.items
    } finally {
      isLoading.value.embedding = false
    }
  }

  async function openDetail(type: RagTabKey, id: number): Promise<void> {
    detailOpen.value = true
    detailLoading.value = true
    try {
      if (type === 'chunk') {
        const data = await ragApi.chunkDetail(id)
        detailPayload.value = { type, id, data }
      } else if (type === 'parsing') {
        const data = await ragApi.parsingDetail(id)
        detailPayload.value = { type, id, data }
      } else {
        const data = await ragApi.embeddingDetail(id)
        detailPayload.value = { type, id, data }
      }
    } finally {
      detailLoading.value = false
    }
  }

  function closeDetail(): void {
    detailOpen.value = false
    detailPayload.value = null
  }

  return {
    chunks,
    parsings,
    embeddings,
    isLoading,
    detailOpen,
    detailLoading,
    detailPayload,
    fetchChunks,
    fetchParsings,
    fetchEmbeddings,
    openDetail,
    closeDetail,
  }
})
