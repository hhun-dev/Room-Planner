<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useDisplay } from 'vuetify'
import RoomCanvasLazy from '@/components/room/RoomCanvasLazy.vue'
import ChatMessageList from './ChatMessageList.vue'
import ChatInput from './ChatInput.vue'

type View = '3d' | 'chat'

const { smAndDown: isMobile } = useDisplay()
const route = useRoute()
const router = useRouter()

const mobileTab = ref<View>(route.query.view === '3d' ? '3d' : 'chat')

watch(mobileTab, async (val) => {
  await router.replace({ query: { ...route.query, view: val } })
})

watch(
  () => route.query.view,
  (v) => {
    if (v === '3d' || v === 'chat') mobileTab.value = v
  },
)
</script>

<template>
  <div
    v-if="!isMobile"
    class="split-container"
  >
    <section
      class="overflow-hidden split-divider"
      aria-label="3D 방 뷰"
    >
      <RoomCanvasLazy />
    </section>
    <section
      class="d-flex flex-column overflow-hidden min-h-0"
      aria-label="채팅"
    >
      <div class="chat-clamp d-flex flex-column flex-grow-1 mx-auto w-100 min-h-0">
        <ChatMessageList />
        <ChatInput />
      </div>
    </section>
  </div>

  <div
    v-else
    class="d-flex flex-column split-container"
  >
    <v-tabs
      v-model="mobileTab"
      grow
      color="primary"
      density="compact"
      aria-label="뷰 전환"
    >
      <v-tab
        value="3d"
        prepend-icon="mdi-cube-outline"
      >
        3D 뷰
      </v-tab>
      <v-tab
        value="chat"
        prepend-icon="mdi-chat-outline"
      >
        채팅
      </v-tab>
    </v-tabs>
    <v-window
      v-model="mobileTab"
      class="flex-grow-1 min-h-0"
    >
      <v-window-item
        value="3d"
        class="h-100 d-flex flex-column overflow-hidden"
      >
        <RoomCanvasLazy />
      </v-window-item>
      <v-window-item
        value="chat"
        class="h-100 d-flex flex-column overflow-hidden"
      >
        <div class="chat-clamp d-flex flex-column flex-grow-1 mx-auto w-100 min-h-0">
          <ChatMessageList />
          <ChatInput />
        </div>
      </v-window-item>
    </v-window>
  </div>
</template>

<style scoped>
/* 데스크톱: 3D 55% / 채팅 45% grid. 모바일: 단일 컬럼 flex.
   AppLayout 헤더 제거 후 100dvh로 채움. */
.split-container { height: 100dvh; }
.split-container:not(.d-flex) {
  display: grid;
  grid-template-rows: 55% 45%;
}
.split-divider { border-bottom: 1px solid rgba(255, 255, 255, 0.08); }
.min-h-0 { min-height: 0; }
.chat-clamp { max-width: 720px; padding-inline: 12px; }
@media (min-width: 600px) { .chat-clamp { padding-inline: 16px; } }
</style>
