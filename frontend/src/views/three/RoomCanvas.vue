<script setup lang="ts">
import { ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useRoomStore } from '@/stores/room'
import { useThreeScene } from '@/composables/useThreeScene'
import { useFurniturePlacement } from '@/composables/useFurniturePlacement'

const containerRef = ref<HTMLElement | null>(null)
const room = useRoomStore()
const { items } = storeToRefs(room)

const { refs: sceneRefs } = useThreeScene(containerRef)

useFurniturePlacement({
  sceneRefs,
  items,
})
</script>

<template>
  <div class="room-canvas">
    <div
      ref="containerRef"
      class="canvas-container"
      role="img"
      aria-label="3D 방 미리보기 — AI 응답으로 배치된 가구. 드래그로 회전, 휠로 확대."
    />
  </div>
</template>

<style scoped>
.room-canvas {
  position: relative;
  height: 100%;
  width: 100%;
}
.canvas-container {
  position: absolute;
  inset: 0;
}
</style>
