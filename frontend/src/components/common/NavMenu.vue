<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const NAV_ITEMS = [
  { key: '/chat', label: '채팅', icon: 'mdi-chat-outline' },
  { key: '/documents', label: 'RAG 파일', icon: 'mdi-file-document-outline' },
  { key: '/rag-results', label: 'RAG 결과', icon: 'mdi-text-box-search-outline' },
  { key: '/evaluation', label: '평가', icon: 'mdi-thumbs-up-down-outline' },
] as const

const route = useRoute()
const activeKey = computed<string>(() => {
  if (route.path.startsWith('/chat')) return '/chat'
  if (route.path.startsWith('/documents')) return '/documents'
  if (route.path.startsWith('/rag-results')) return '/rag-results'
  if (route.path.startsWith('/evaluation')) return '/evaluation'
  return '/chat'
})
</script>

<template>
  <v-tabs
    :model-value="activeKey"
    density="comfortable"
    color="primary"
    align-tabs="center"
    aria-label="주 메뉴"
  >
    <v-tab
      v-for="item in NAV_ITEMS"
      :key="item.key"
      :value="item.key"
      :to="item.key"
      :prepend-icon="item.icon"
    >
      {{ item.label }}
    </v-tab>
  </v-tabs>
</template>
