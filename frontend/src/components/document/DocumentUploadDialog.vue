<script setup lang="ts">
import { ref } from 'vue'
import { useDocumentStore } from '@/stores/document'
import { useUiStore } from '@/stores/ui'
import { formatBytes } from '@/utils/format'

defineProps<{ modelValue: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [v: boolean] }>()

const docStore = useDocumentStore()
const ui = useUiStore()
const file = ref<File | null>(null)
const useOcr = ref(false)
const submitting = ref(false)

function onFileUpdate(v: File | File[] | null | undefined): void {
  if (v instanceof File) file.value = v
  else if (Array.isArray(v) && v[0]) file.value = v[0]
  else file.value = null
}

async function onSubmit(): Promise<void> {
  if (!file.value || submitting.value) return
  submitting.value = true
  try {
    await docStore.upload(file.value, { useOcr: useOcr.value })
    ui.pushToast({ message: `${file.value.name} 업로드 완료`, type: 'success' })
    file.value = null
    useOcr.value = false
    emit('update:modelValue', false)
  } catch (e) {
    ui.pushToast({ message: e instanceof Error ? e.message : '업로드 실패', type: 'error' })
  } finally {
    submitting.value = false
  }
}

function close(): void {
  if (submitting.value) return
  file.value = null
  useOcr.value = false
  emit('update:modelValue', false)
}
</script>

<template>
  <v-dialog
    :model-value="modelValue"
    max-width="480"
    @update:model-value="close"
  >
    <v-card>
      <v-card-title class="pa-4">
        문서 업로드
      </v-card-title>
      <v-card-text>
        <v-file-input
          :model-value="file"
          label="PDF / Markdown / TXT"
          accept=".pdf,.md,.txt"
          prepend-icon="mdi-file-upload-outline"
          show-size
          :disabled="submitting"
          @update:model-value="onFileUpdate"
        />
        <p
          v-if="file"
          class="text-caption text-medium-emphasis mb-0 mt-2"
        >
          업로드 대상: <strong>{{ file.name }}</strong> · {{ formatBytes(file.size) }}
        </p>
        <v-checkbox
          v-model="useOcr"
          label="OCR 사용 (스캔 PDF — 별도 hybrid 서버 기동 필요)"
          :disabled="submitting"
          density="compact"
          hide-details
          class="mt-2"
        />
      </v-card-text>
      <v-card-actions class="pa-4 pt-0">
        <v-spacer />
        <v-btn
          variant="text"
          :disabled="submitting"
          @click="close"
        >
          취소
        </v-btn>
        <v-btn
          color="primary"
          :disabled="!file"
          :loading="submitting"
          @click="onSubmit"
        >
          업로드
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
