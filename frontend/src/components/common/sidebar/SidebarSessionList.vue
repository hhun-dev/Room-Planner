<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useChatStore } from '@/stores/chat'
import { useUiStore } from '@/stores/ui'
import { useInfiniteScroll } from '@/composables/useInfiniteScroll'
import ChatSessionListItem from '@/components/chat/ChatSessionListItem.vue'

const props = defineProps<{ isMobile: boolean }>()
const chat = useChatStore()
const ui = useUiStore()
const router = useRouter()
const sentinel = ref<HTMLElement | null>(null)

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
  if (chat.sessions.length > 0) return
  try {
    await chat.loadFirstPage()
  } catch (e) {
    ui.pushToast({ message: e instanceof Error ? e.message : '세션 로드 실패', type: 'error' })
  }
})

async function onSelectSession(sessionId: number): Promise<void> {
  try {
    await chat.selectSession(sessionId)
    await router.push({ name: 'chat-session', params: { sessionId: String(sessionId) } })
  } catch (e) {
    ui.pushToast({ message: e instanceof Error ? e.message : '세션 열기 실패', type: 'error' })
  }
  if (props.isMobile) ui.toggleMobileNav(false)
}

async function onNewChat(): Promise<void> {
  chat.startNewChatDraft()
  await router.push({ name: 'chat' })
  if (props.isMobile) ui.toggleMobileNav(false)
}
</script>

<template>
  <div>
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
    </div>
  </div>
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
</style>
