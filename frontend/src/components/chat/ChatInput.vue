<script setup lang="ts">
import { computed, ref } from 'vue'
import type { LLMProvider } from '@/types/chat'
import { useChatStore } from '@/stores/chat'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import { useRoomStore } from '@/stores/room'
import { DAILY_CALL_LIMIT } from '@/utils/constants'

const chat = useChatStore()
const auth = useAuthStore()
const ui = useUiStore()
const room = useRoomStore()

const input = ref('')
const llm = ref<LLMProvider>('openai')

const LLM_OPTIONS = [
  { title: 'gpt-4o-mini', value: 'openai' as const },
  { title: 'Gemini (추후 지원)', value: 'gemini' as const, props: { disabled: true } },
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
    class="chat-input pa-5"
    role="form"
    aria-label="메시지 전송"
  >
    <v-sheet
      class="d-flex align-center ga-1 pa-2 input-shell pb-3"
      rounded="xl"
      border
    >
      <v-select
        v-model="llm"
        :items="LLM_OPTIONS"
        item-title="title"
        item-value="value"
        variant="plain"
        density="comfortable"
        hide-details
        aria-label="LLM 선택"
        class="llm-select flex-grow-0"
      />
      <v-divider
        vertical
        class="my-1"
      />
      <v-textarea
        v-model="input"
        placeholder="메시지 입력 (Enter 전송, Shift+Enter 줄바꿈)"
        rows="1"
        max-rows="6"
        auto-grow
        variant="plain"
        density="comfortable"
        hide-details
        :disabled="chat.isStreaming"
        aria-label="메시지 입력"
        class="flex-grow-1"
        @keydown="onKeydown"
      />
      <!-- 3D 결과가 한 번 생성되면 닫혀도 다시 열 수 있도록 토글 노출. -->
      <v-btn
        v-if="room.items.length > 0 && !room.isOverlayOpen"
        icon="mdi-cube-outline"
        variant="text"
        size="small"
        aria-label="3D 미리보기 다시 열기"
        @click="room.openOverlay()"
      />
      <v-btn
        v-if="chat.isStreaming"
        icon="mdi-stop"
        color="error"
        variant="flat"
        rounded="pill"
        size="small"
        aria-label="전송 중단"
        @click="chat.abortStreaming()"
      />
      <v-btn
        v-else
        icon="mdi-send"
        color="primary"
        variant="flat"
        rounded="pill"
        size="small"
        :disabled="disabled"
        aria-label="전송"
        @click="submit"
      />
    </v-sheet>
    <p
      v-if="outOfQuota"
      class="text-caption text-error mt-2 mb-0 px-2"
    >
      오늘 호출 한도({{ DAILY_CALL_LIMIT }}회)를 초과했습니다.
    </p>
  </div>
</template>

<style scoped>
/* 부모 flex column 안에서 항상 하단 고정. */
.chat-input {
  flex-shrink: 0;
}
/* 외곽선·라운드는 v-sheet 의 border/rounded 가 담당. focus-within 강조만 추가. */
.input-shell:focus-within {
  border-color: rgb(var(--v-theme-primary)) !important;
  box-shadow: 0 0 0 3px rgba(var(--v-theme-primary), 0.18);
}
.llm-select {
  min-width: 132px;
  max-width: 156px;
}
.llm-select :deep(.v-field__input) {
  align-items: center;
  justify-content: center;
  text-align: center;
  min-height: 100%;
}
.llm-select :deep(.v-select__selection) {
  justify-content: center;
  width: 100%;
}
</style>
