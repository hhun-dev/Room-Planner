import { defineStore } from 'pinia'
import { ref } from 'vue'
import type {
  ChunkRowOut,
  DetailPayload,
  EmbeddingRowOut,
  ParsingRowOut,
  RagTabKey,
} from '@/types/rag'
import {
  mockChunkRows,
  mockParsingRows,
  mockEmbeddingRows,
  mockChunkDetail,
  mockParsingDetail,
  mockEmbeddingDetail,
} from '@/types/mock/rag'

// 백엔드 미구현 — 항상 mock 데이터 사용. SideBar mock chip + 페이지 alert로 명시.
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
      chunks.value = mockChunkRows
    } finally {
      isLoading.value.chunk = false
    }
  }

  async function fetchParsings(): Promise<void> {
    isLoading.value.parsing = true
    try {
      parsings.value = mockParsingRows
    } finally {
      isLoading.value.parsing = false
    }
  }

  async function fetchEmbeddings(): Promise<void> {
    isLoading.value.embedding = true
    try {
      embeddings.value = mockEmbeddingRows
    } finally {
      isLoading.value.embedding = false
    }
  }

  async function openDetail(type: RagTabKey, id: number): Promise<void> {
    detailOpen.value = true
    detailLoading.value = true
    try {
      if (type === 'chunk') {
        detailPayload.value = { type, id, data: mockChunkDetail(id) }
      } else if (type === 'parsing') {
        detailPayload.value = { type, id, data: mockParsingDetail(id) }
      } else {
        detailPayload.value = { type, id, data: mockEmbeddingDetail(id) }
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
