<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useDisplay } from 'vuetify'
import { useChatStore } from '@/stores/chat'
import { useUiStore } from '@/stores/ui'
import { useAuthStore } from '@/stores/auth'
import { useInfiniteScroll } from '@/composables/useInfiniteScroll'
import { useDocumentStats } from '@/composables/useDocumentStats'
import ChatSessionListItem from '@/components/chat/ChatSessionListItem.vue'
import { DAILY_CALL_LIMIT } from '@/utils/constants'

const chat = useChatStore()
const ui = useUiStore()
const auth = useAuthStore()
const router = useRouter()
const { smAndDown: isMobile } = useDisplay()
const stats = useDocumentStats()
const sentinel = ref<HTMLElement | null>(null)

const NAV = [
  { to: '/chat',        label: '채팅',     icon: 'mdi-chat-outline',             mock: false },
  { to: '/documents',   label: 'RAG 파일', icon: 'mdi-file-document-outline',    mock: false },
  { to: '/rag-results', label: 'RAG 결과', icon: 'mdi-text-box-search-outline',  mock: true  },
  { to: '/evaluation',  label: '평가',     icon: 'mdi-thumbs-up-down-outline',   mock: true  },
] as const

useInfiniteScroll({
  sentinel,
  hasMore: computed(() => chat.hasMoreSessions),
  onLoadMore: async () => {
    try {
      await chat.loadNextPage()
    } catch (e) {
      ui.pushToast({ message: e instanceof Error ? e.message : '세션 로드 실패', type: 'error' })
    }
  },
})

onMounted(async () => {
  if (chat.sessions.length === 0) {
    try {
      await chat.loadFirstPage()
    } catch (e) {
      ui.pushToast({ message: e instanceof Error ? e.message : '세션 로드 실패', type: 'error' })
    }
  }
})

async function onSelectSession(sessionId: number): Promise<void> {
  try {
    await chat.selectSession(sessionId)
    await router.push({ name: 'chat-session', params: { sessionId: String(sessionId) } })
  } catch (e) {
    ui.pushToast({ message: e instanceof Error ? e.message : '세션 열기 실패', type: 'error' })
  }
  if (isMobile.value) ui.toggleMobileNav(false)
}

async function onNewChat(): Promise<void> {
  chat.startNewChatDraft()
  await router.push({ name: 'chat' })
  if (isMobile.value) ui.toggleMobileNav(false)
}

function onLogout(): void {
  auth.logout()
  void router.replace({ name: 'login' })
}
</script>

<template>
  <v-navigation-drawer
    id="app-sidebar-drawer"
    :permanent="!isMobile"
    :temporary="isMobile"
    :model-value="!isMobile ? true : ui.mobileNavOpen"
    width="280"
    location="left"
    aria-label="앱 네비게이션"
    tag="aside"
    @update:model-value="(v: boolean) => isMobile && ui.toggleMobileNav(v)"
  >
    <div class="d-flex align-center justify-space-between px-4 py-3">
      <span class="text-subtitle-1 font-weight-bold">Room Planner</span>
      <v-btn
        v-if="isMobile"
        icon="mdi-close"
        variant="text"
        size="small"
        aria-label="메뉴 닫기"
        @click="ui.toggleMobileNav(false)"
      />
    </div>
    <v-divider />

    <div class="d-flex ga-2 px-4 py-3 flex-wrap">
      <v-chip
        size="small"
        prepend-icon="mdi-puzzle-edit-outline"
        :color="stats.processingCount.value > 0 ? 'secondary' : undefined"
      >
        Chunking {{ stats.processingCount.value }}
      </v-chip>
      <v-chip
        size="small"
        prepend-icon="mdi-vector-circle"
        :color="stats.readyCount.value > 0 ? 'primary' : undefined"
      >
        Embedding {{ stats.readyCount.value }}
      </v-chip>
    </div>
    <v-divider />

    <v-list
      nav
      density="comfortable"
    >
      <v-list-item
        v-for="item in NAV"
        :key="item.to"
        :to="item.to"
        :prepend-icon="item.icon"
        :title="item.label"
      >
        <template
          v-if="item.mock"
          #append
        >
          <v-chip
            size="x-small"
            color="warning"
          >
            Mock
          </v-chip>
        </template>
      </v-list-item>
    </v-list>
    <v-divider />

    <div class="pa-3">
      <v-btn
        block
        color="primary"
        prepend-icon="mdi-plus"
        @click="onNewChat"
      >
        새 채팅
      </v-btn>
    </div>
    <v-divider />

    <div
      v-if="chat.sessions.length === 0 && !chat.isLoadingSessions"
      class="pa-4 text-body-2 text-medium-emphasis"
    >
      세션이 없습니다.
    </div>
    <TransitionGroup
      name="session-fade"
      tag="div"
    >
      <ChatSessionListItem
        v-for="session in chat.sessions"
        :key="session.id"
        :session="session"
        :active="session.id === chat.currentSessionId"
        @select="() => onSelectSession(session.id)"
      />
    </TransitionGroup>
    <div
      ref="sentinel"
      class="text-center py-3"
    >
      <v-progress-circular
        v-if="chat.isLoadingSessions"
        indeterminate
        size="24"
      />
      <span
        v-else-if="!chat.hasMoreSessions && chat.sessions.length > 0"
        class="text-caption text-medium-emphasis"
      >— 끝 —</span>
    </div>

    <template #append>
      <v-divider />
      <div class="d-flex align-center justify-space-between pa-3">
        <div class="d-flex flex-column min-w-0">
          <span class="text-body-2 text-truncate">
            {{ auth.user?.email ?? '—' }}
          </span>
          <span class="text-caption text-medium-emphasis">
            {{ auth.dailyCallCount }}/{{ DAILY_CALL_LIMIT }} · {{ auth.user?.role ?? 'guest' }}
          </span>
        </div>
        <v-btn
          icon="mdi-logout"
          variant="text"
          size="small"
          aria-label="로그아웃"
          @click="onLogout"
        />
      </div>
    </template>
  </v-navigation-drawer>
</template>

<style scoped>
.session-fade-enter-active,
.session-fade-leave-active {
  transition: opacity 200ms ease-out;
}
.session-fade-enter-from,
.session-fade-leave-to {
  opacity: 0;
}
.min-w-0 {
  min-width: 0;
  max-width: 180px;
}
</style>
