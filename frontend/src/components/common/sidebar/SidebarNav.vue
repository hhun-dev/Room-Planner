<script setup lang="ts">
const NAV = [
  { to: '/chat', label: '채팅', icon: 'mdi-chat-outline' },
  { to: '/rag', label: 'RAG', icon: 'mdi-text-box-search-outline' },
] as const
</script>

<template>
  <!-- 채팅 / RAG 를 가로 segmented 버튼으로 나열. flex-grow-1 로 폭을 동일하게 분배. -->
  <div class="d-flex ga-2 px-2 py-2">
    <v-btn
      v-for="item in NAV"
      :key="item.to"
      :to="item.to"
      :prepend-icon="item.icon"
      variant="tonal"
      class="flex-grow-1 text-none"
    >
      {{ item.label }}
    </v-btn>
  </div>
</template>
