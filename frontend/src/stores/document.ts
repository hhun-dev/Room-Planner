import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { DocumentOut, DocumentStatus } from '@/types/document'
import { documentApi } from '@/api/document'

export const useDocumentStore = defineStore('document', () => {
  const items = ref<DocumentOut[]>([])
  const isLoading = ref(false)
  const isUploading = ref(false)

  const byStatus = computed(() => (status: DocumentStatus) =>
    items.value.filter((d) => d.status === status),
  )

  // Chunking·Embedding은 백엔드의 단일 status로 분리 매핑.
  // - Chunking 진행 = pending|processing
  // - Embedding 완료 = ready
  const stats = computed(() => ({
    processingCount: items.value.filter((d) => d.status === 'pending' || d.status === 'processing').length,
    readyCount: items.value.filter((d) => d.status === 'ready').length,
    failedCount: items.value.filter((d) => d.status === 'failed').length,
    totalCount: items.value.length,
  }))

  async function fetchAll(): Promise<void> {
    isLoading.value = true
    try {
      items.value = await documentApi.list()
    } finally {
      isLoading.value = false
    }
  }

  async function upload(file: File, options?: { useOcr?: boolean }): Promise<DocumentOut> {
    isUploading.value = true
    try {
      const doc = await documentApi.upload(file, options)
      items.value = [doc, ...items.value]
      return doc
    } finally {
      isUploading.value = false
    }
  }

  async function remove(id: number): Promise<void> {
    await documentApi.remove(id)
    items.value = items.value.filter((d) => d.id !== id)
  }

  return { items, isLoading, isUploading, byStatus, stats, fetchAll, upload, remove }
})
