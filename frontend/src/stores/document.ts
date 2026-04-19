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

  async function fetchAll(): Promise<void> {
    isLoading.value = true
    try {
      items.value = await documentApi.list()
    } finally {
      isLoading.value = false
    }
  }

  async function upload(file: File): Promise<DocumentOut> {
    isUploading.value = true
    try {
      const doc = await documentApi.upload(file)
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

  return { items, isLoading, isUploading, byStatus, fetchAll, upload, remove }
})
