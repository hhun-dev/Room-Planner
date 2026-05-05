import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { DetailPayload, RagDocumentSummary, RagTabKey } from '@/types/rag'
import { ragApi } from '@/api/rag'

// 3탭이 같은 documents 데이터를 다른 컬럼 조합으로 표시 — array 1개로 충분.
export const useRagStore = defineStore('rag', () => {
  const documents = ref<RagDocumentSummary[]>([])
  const isLoading = ref(false)
  const detailOpen = ref(false)
  const detailLoading = ref(false)
  const detailPayload = ref<DetailPayload | null>(null)

  async function fetchDocuments(): Promise<void> {
    isLoading.value = true
    try {
      documents.value = await ragApi.listDocuments()
    } finally {
      isLoading.value = false
    }
  }

  async function openDetail(type: RagTabKey, documentId: number): Promise<void> {
    detailOpen.value = true
    detailLoading.value = true
    try {
      if (type === 'chunk') {
        const data = await ragApi.getChunks(documentId)
        detailPayload.value = { type, documentId, data }
      } else if (type === 'parsing') {
        const data = await ragApi.getParsing(documentId)
        detailPayload.value = { type, documentId, data }
      } else {
        const data = await ragApi.getEmbedding(documentId)
        detailPayload.value = { type, documentId, data }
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
    documents,
    isLoading,
    detailOpen,
    detailLoading,
    detailPayload,
    fetchDocuments,
    openDetail,
    closeDetail,
  }
})
