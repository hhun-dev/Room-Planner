<script setup lang="ts">
import { ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useRoomStore } from '@/stores/room'
import { useThreeScene } from '@/composables/useThreeScene'
import { useFurniturePlacement, FURNITURE_META } from '@/composables/useFurniturePlacement'
import type { FurnitureType } from '@/types/room'

const containerRef = ref<HTMLElement | null>(null)
const room = useRoomStore()
const { items, selectedType, isSaving } = storeToRefs(room)

const { refs: sceneRefs } = useThreeScene(containerRef)

useFurniturePlacement({
  container: containerRef,
  sceneRefs,
  items,
  selectedType,
  isCellOccupied: (x, z) => room.isCellOccupied(x, z),
  onPlace: (x, z) => room.placeAt(x, z),
  onRemove: (id) => room.removeItem(id),
})

const FURNITURE_BUTTONS = (Object.keys(FURNITURE_META) as FurnitureType[]).map((t) => ({
  value: t,
  label: FURNITURE_META[t].label,
  icon: FURNITURE_META[t].icon,
}))

function onToggle(v: FurnitureType | null | undefined): void {
  room.setSelectedType(v ?? null)
}
</script>

<template>
  <div class="room-canvas">
    <div
      ref="containerRef"
      class="canvas-container"
      role="img"
      aria-label="3D 방 뷰 — 가구 선택 후 빈 셀 클릭으로 배치"
    />
    <div class="toolbar pa-2 d-flex align-center ga-2 flex-wrap">
      <v-btn-toggle
        :model-value="selectedType"
        density="comfortable"
        color="primary"
        variant="tonal"
        rounded="lg"
        @update:model-value="onToggle"
      >
        <v-btn
          v-for="f in FURNITURE_BUTTONS"
          :key="f.value"
          :value="f.value"
          :prepend-icon="f.icon"
          size="small"
        >
          {{ f.label }}
        </v-btn>
      </v-btn-toggle>
      <v-btn
        v-if="selectedType"
        variant="text"
        size="small"
        prepend-icon="mdi-close"
        @click="room.setSelectedType(null)"
      >
        선택 해제
      </v-btn>
      <v-spacer />
      <v-chip
        v-if="isSaving"
        size="small"
        color="info"
        variant="tonal"
        prepend-icon="mdi-content-save-outline"
      >
        저장 중
      </v-chip>
      <v-chip
        size="small"
        variant="outlined"
        prepend-icon="mdi-grid"
      >
        {{ items.length }}개
      </v-chip>
    </div>
    <div class="help-hint pa-2 text-caption text-medium-emphasis">
      가구 선택 → 빈 셀 클릭 · 가구 클릭 시 제거 · 드래그로 회전 · 휠로 확대
    </div>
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
.toolbar {
  position: absolute;
  top: 8px;
  left: 8px;
  right: 8px;
  background: rgba(22, 27, 34, 0.82);
  backdrop-filter: blur(6px);
  border-radius: 12px;
  z-index: 2;
}
.help-hint {
  position: absolute;
  bottom: 8px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(22, 27, 34, 0.75);
  border-radius: 6px;
  z-index: 2;
  white-space: nowrap;
}
</style>
