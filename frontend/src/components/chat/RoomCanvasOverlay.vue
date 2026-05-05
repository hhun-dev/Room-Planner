<script setup lang="ts">
import { useRoomStore } from '@/stores/room'
import RoomCanvasLazy from '@/components/room/RoomCanvasLazy.vue'

// 채팅 응답에 layout 이 포함되면 room.openOverlay() 가 호출되어 자동으로 표시된다.
// ESC, 우상단 X, 배경 클릭으로 닫기. v-dialog 가 포커스 트랩과 ESC 핸들링을 제공.
const room = useRoomStore()

function onUpdate(v: boolean): void {
  if (!v) room.closeOverlay()
}
</script>

<template>
  <v-dialog
    :model-value="room.isOverlayOpen"
    fullscreen
    transition="dialog-bottom-transition"
    aria-label="3D 방 미리보기"
    @update:model-value="onUpdate"
  >
    <v-card
      class="d-flex flex-column"
      tile
    >
      <v-toolbar
        density="compact"
        color="surface"
      >
        <v-toolbar-title>3D 방 미리보기</v-toolbar-title>
        <v-spacer />
        <v-btn
          icon="mdi-close"
          aria-label="3D 미리보기 닫기"
          @click="room.closeOverlay()"
        />
      </v-toolbar>
      <div class="overlay-canvas flex-grow-1 min-h-0">
        <RoomCanvasLazy />
      </div>
    </v-card>
  </v-dialog>
</template>

<style scoped>
.min-h-0 { min-height: 0; }
.overlay-canvas { position: relative; }
</style>
