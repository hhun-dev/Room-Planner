<script setup lang="ts">
import { computed, ref } from 'vue'
import type { LLMProvider } from '@/types/chat'
import { useChatStore } from '@/stores/chat'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'

const chat = useChatStore()
const auth = useAuthStore()
const ui = useUiStore()

const input = ref('')
const llm = ref<LLMProvider>('openai')

const LLM_OPTIONS = [
  { title: 'OpenAI GPT', value: 'openai' as const },
  { title: 'Google Gemini (추후 지원)', value: 'gemini' as const, props: { disabled: true } },
]

const outOfQuota = computed(() => auth.remainingCalls === 0)
const disabled = computed(() =>
  chat.isStreaming || input.value.trim().length === 0 || outOfQuota.value,
)

async function submit(): Promise<void> {
  if (disabled.value) return
  const content = input.value.trim()
  input.value = ''
  try {
    await chat.sendMessage(content, llm.value)
  } catch (e) {
    ui.pushToast({ message: e instanceof Error ? e.message : '전송 실패', type: 'error' })
  }
}

function onKeydown(e: KeyboardEvent): void {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
    e.preventDefault()
    submit().catch(() => { /* submit 내부에서 toast 처리 */ })
  }
}
</script>

<template>
  <div
    class="chat-input pa-3"
    role="form"
    aria-label="메시지 전송"
  >
    <div class="d-flex align-end ga-2">
      <v-select
        v-model="llm"
        :items="LLM_OPTIONS"
        item-title="title"
        item-value="value"
        density="compact"
        hide-details
        variant="outlined"
        aria-label="LLM 선택"
        style="max-width: 160px; min-width: 140px"
      />
      <v-textarea
        v-model="input"
        placeholder="메시지 입력 (Enter 전송, Shift+Enter 줄바꿈)"
        rows="2"
        max-rows="6"
        auto-grow
        hide-details
        variant="outlined"
        :disabled="chat.isStreaming"
        aria-label="메시지 입력"
        @keydown="onKeydown"
      />
      <v-btn
        v-if="chat.isStreaming"
        icon="mdi-stop"
        color="error"
        variant="tonal"
        aria-label="전송 중단"
        @click="chat.abortStreaming()"
      />
      <v-btn
        v-else
        icon="mdi-send"
        color="primary"
        :disabled="disabled"
        aria-label="전송"
        @click="submit"
      />
    </div>
    <p
      v-if="outOfQuota"
      class="text-caption text-error mt-2 mb-0"
    >
      오늘 호출 한도(5회)를 초과했습니다.
    </p>
  </div>
</template>

<style scoped>
.chat-input {
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  background: rgb(var(--v-theme-surface));
  /* 부모 flex column 안에서 항상 하단 고정. ChatMessageList 가 flex-grow 로 남은 공간 차지. */
  flex-shrink: 0;
}
</style>
