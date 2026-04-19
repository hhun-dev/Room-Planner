<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useDocumentStore } from '@/stores/document'
import { useUiStore } from '@/stores/ui'
import DocumentTable from '@/components/document/DocumentTable.vue'
import DocumentUploadDialog from '@/components/document/DocumentUploadDialog.vue'

const doc = useDocumentStore()
const ui = useUiStore()
const uploadOpen = ref(false)

onMounted(async () => {
  try {
    await doc.fetchAll()
  } catch (e) {
    ui.pushToast({ message: e instanceof Error ? e.message : '문서 로드 실패', type: 'error' })
  }
})

async function onRemove(id: number): Promise<void> {
  try {
    await doc.remove(id)
    ui.pushToast({ message: '삭제 완료', type: 'success' })
  } catch (e) {
    ui.pushToast({ message: e instanceof Error ? e.message : '삭제 실패', type: 'error' })
  }
}
</script>

<template>
  <h1
    class="sr-only"
    tabindex="-1"
  >
    RAG 파일 관리
  </h1>
  <v-container
    class="py-6"
    max-width="1400"
  >
    <div class="d-flex align-center justify-space-between flex-wrap ga-3 mb-6">
      <div>
        <h2 class="text-h4 font-weight-bold">
          RAG 파일 관리
        </h2>
        <p class="text-body-2 text-medium-emphasis mt-1 mb-0">
          인테리어 문서 업로드 · 청킹 및 임베딩 상태 확인
        </p>
      </div>
      <v-btn
        color="primary"
        prepend-icon="mdi-upload"
        @click="uploadOpen = true"
      >
        업로드
      </v-btn>
    </div>
    <v-card border>
      <DocumentTable
        :items="doc.items"
        :loading="doc.isLoading"
        @remove="onRemove"
      />
    </v-card>
  </v-container>
  <DocumentUploadDialog v-model="uploadOpen" />
</template>
