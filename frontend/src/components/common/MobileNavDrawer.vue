<script setup lang="ts">
import { useUiStore } from '@/stores/ui'

const ui = useUiStore()

const NAV_ITEMS = [
  { to: '/chat', label: '채팅', icon: 'mdi-chat-outline' },
  { to: '/documents', label: 'RAG 파일', icon: 'mdi-file-document-outline' },
  { to: '/rag-results', label: 'RAG 결과', icon: 'mdi-text-box-search-outline' },
  { to: '/evaluation', label: '평가', icon: 'mdi-thumbs-up-down-outline' },
] as const
</script>

<template>
  <v-navigation-drawer
    id="mobile-nav-drawer"
    v-model="ui.mobileNavOpen"
    temporary
    width="260"
    location="left"
    aria-label="주 메뉴"
  >
    <v-list
      nav
      density="comfortable"
    >
      <v-list-item
        v-for="item in NAV_ITEMS"
        :key="item.to"
        :to="item.to"
        :title="item.label"
        :prepend-icon="item.icon"
        @click="ui.toggleMobileNav(false)"
      />
    </v-list>
  </v-navigation-drawer>
</template>
