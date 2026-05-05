import { computed, onMounted, type ComputedRef } from 'vue'
import { storeToRefs } from 'pinia'
import { useDocumentStore } from '@/stores/document'

export interface DocumentStatsRefs {
  processingCount: ComputedRef<number>
  readyCount: ComputedRef<number>
  failedCount: ComputedRef<number>
}

export function useDocumentStats(): DocumentStatsRefs {
  const store = useDocumentStore()
  const { stats, items } = storeToRefs(store)

  onMounted(async () => {
    if (items.value.length === 0) {
      try {
        await store.fetchAll()
      } catch {
        // store fetchAll의 호출자 (DocumentsView)가 toast로 알림. chip은 0으로 시작.
      }
    }
  })

  return {
    processingCount: computed(() => stats.value.processingCount),
    readyCount: computed(() => stats.value.readyCount),
    failedCount: computed(() => stats.value.failedCount),
  }
}
