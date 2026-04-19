<script setup lang="ts">
import { defineAsyncComponent } from 'vue'

// three.js가 포함된 chunk는 이 컴포넌트가 렌더될 때만 로드된다.
// 초기 번들에는 포함되지 않음 — Network 탭에서 chunk 분리 확인 가능.
const RoomCanvas = defineAsyncComponent({
  loader: () => import('@/views/three/RoomCanvas.vue'),
  timeout: 10_000,
  suspensible: true,
})
</script>

<template>
  <Suspense>
    <template #default>
      <RoomCanvas />
    </template>
    <template #fallback>
      <div class="lazy-fallback d-flex align-center justify-center">
        <div class="text-center">
          <v-progress-circular
            indeterminate
            color="primary"
            size="40"
            aria-label="3D 뷰 로딩 중"
          />
          <p class="text-caption text-medium-emphasis mt-3">
            3D 뷰 로드 중…
          </p>
        </div>
      </div>
    </template>
  </Suspense>
</template>

<style scoped>
.lazy-fallback {
  height: 100%;
  width: 100%;
  background:
    radial-gradient(ellipse at center, rgba(123, 92, 255, 0.08) 0%, transparent 70%),
    rgb(var(--v-theme-background));
}
</style>
