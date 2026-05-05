<script setup lang="ts">
import { onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useChatStore } from '@/stores/chat'
import { useRoomStore } from '@/stores/room'
import { useUiStore } from '@/stores/ui'
import { mockDefaultRoomId } from '@/types/mock/room'
import RoomAndChatSplit from '@/components/chat/RoomAndChatSplit.vue'
import CitationPanel from '@/components/chat/CitationPanel.vue'

const chat = useChatStore()
const room = useRoomStore()
const route = useRoute()
const ui = useUiStore()

async function syncSession(): Promise<void> {
  const rawId = route.params.sessionId
  if (typeof rawId === 'string' && rawId.length > 0) {
    const id = Number(rawId)
    if (!Number.isNaN(id)) {
      try {
        await chat.selectSession(id)
      } catch (e) {
        ui.pushToast({ message: e instanceof Error ? e.message : '세션을 열 수 없습니다.', type: 'error' })
      }
      return
    }
  }
  // URL에 sessionId 없음 → 최근 세션 자동 선택 (결정 A)
  try {
    await chat.autoSelectLatest()
  } catch {
    // 세션이 하나도 없을 수 있음 — 새 채팅 드래프트로 둠
    chat.startNewChatDraft()
  }
}

onMounted(async () => {
  const tasks: Promise<unknown>[] = []
  if (chat.sessions.length === 0) tasks.push(chat.loadFirstPage())
  try {
    await Promise.all(tasks)
  } catch (e) {
    ui.pushToast({ message: e instanceof Error ? e.message : '초기 로드 실패', type: 'error' })
  }
  // rooms 백엔드 미구현 — 404 예상. 구현되면 이 가드 제거하고 위 tasks에 합류.
  if (!room.room) {
    void room.loadRoom(mockDefaultRoomId).catch(() => undefined)
  }
  await syncSession()
})

watch(
  () => route.params.sessionId,
  () => { void syncSession() },
)
</script>

<template>
  <h1
    class="sr-only"
    tabindex="-1"
  >
    채팅
  </h1>
  <RoomAndChatSplit />
  <CitationPanel />
</template>
