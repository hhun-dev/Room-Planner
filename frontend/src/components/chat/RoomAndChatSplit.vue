<script setup lang="ts">
import ChatMessageList from './ChatMessageList.vue'
import ChatInput from './ChatInput.vue'

// 채팅 풀스크린 레이아웃. 3D 뷰는 RoomCanvasOverlay 가 별도로 마운트되며
// AI 응답에 layout 이 포함될 때만 자동 표시된다.
</script>

<template>
  <div class="chat-shell d-flex flex-column">
    <div class="chat-clamp d-flex flex-column flex-grow-1 mx-auto w-100 min-h-0">
      <ChatMessageList />
      <ChatInput />
    </div>
  </div>
</template>

<style scoped>
/* AppLayout 헤더 제거 후 100dvh 로 채움. */
.chat-shell { height: 100dvh; }
.min-h-0 { min-height: 0; }
.chat-clamp {
  max-width: 1280px;
  padding-inline: 12px;
}
@media (min-width: 600px) {
  .chat-clamp { padding-inline: 16px; }
}
</style>
