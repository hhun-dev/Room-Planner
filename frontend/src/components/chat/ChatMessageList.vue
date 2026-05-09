<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { useChatStore } from '@/stores/chat'
import ChatMessageBubble from './ChatMessageBubble.vue'

const chat = useChatStore()
const listRef = ref<HTMLElement | null>(null)

async function scrollToBottom(): Promise<void> {
  await nextTick()
  const el = listRef.value
  if (el) el.scrollTop = el.scrollHeight
}

watch(() => chat.currentMessages.length, () => { void scrollToBottom() })
watch(() => chat.streamingText, () => { void scrollToBottom() })
watch(() => chat.currentSessionId, () => { void scrollToBottom() })
</script>

<template>
  <div
    ref="listRef"
    class="message-list px-4 py-12"
    aria-live="polite"
    aria-label="대화 내역"
  >
    <div
      v-if="chat.currentMessages.length === 0 && !chat.isStreaming"
      class="d-flex align-center justify-center text-medium-emphasis"
      style="height: 100%"
    >
      <div class="text-center">
        <v-icon
          size="48"
          class="mb-2"
        >
          mdi-message-text-outline
        </v-icon>
        <p class="text-body-2">
          메시지를 입력해 대화를 시작하세요.
        </p>
      </div>
    </div>
    <TransitionGroup
      name="msg-list"
      tag="div"
    >
      <ChatMessageBubble
        v-for="msg in chat.currentMessages"
        :key="msg.id"
        :message="msg"
      />
    </TransitionGroup>
    <div
      v-if="chat.isStreaming"
      class="d-flex justify-start mb-3"
    >
      <v-card
        variant="flat"
        rounded="lg"
        class="bubble bubble-assistant pa-3"
      >
        <span class="text-pre">{{ chat.streamingText }}</span>
        <v-icon
          class="ml-1 cursor-blink"
          size="small"
        >
          mdi-circle-small
        </v-icon>
      </v-card>
    </div>
    <v-alert
      v-if="chat.streamingError"
      type="error"
      variant="tonal"
      class="mt-2"
      closable
      @click:close="chat.streamingError = null"
    >
      {{ chat.streamingError }}
    </v-alert>
  </div>
</template>

<style scoped>
.message-list {
  /* 부모가 flex column 일 때 남은 공간을 채우면서 내부에서 스크롤. */
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
}
.bubble { max-width: 80%; min-width: 0; }
/* 스트리밍 중 임시 말풍선 — ChatMessageBubble 의 assistant 스타일과 일치시킨다. */
.bubble-assistant {
  background-color: rgb(var(--v-theme-surface-variant)) !important;
  border: 1px solid rgb(var(--v-theme-surface-light));
  color: rgb(var(--v-theme-on-surface));
}
.text-pre {
  white-space: pre-wrap;
  word-break: break-word;
  color: rgb(var(--v-theme-on-surface));
}
.msg-list-enter-active,
.msg-list-leave-active {
  transition: all 200ms ease-out;
}
.msg-list-enter-from {
  opacity: 0;
  transform: translateY(10px);
}
.cursor-blink { animation: blink 1s infinite; opacity: 0.6; }
@keyframes blink { 50% { opacity: 0; } }
</style>
