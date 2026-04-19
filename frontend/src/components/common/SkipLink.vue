<script setup lang="ts">
// 키보드 탭 시 가장 먼저 focus되는 링크. focus 해제 시 화면 밖으로 숨김.
</script>

<template>
  <a
    class="skip-link"
    href="#main-content"
  >본문으로 건너뛰기</a>
</template>

<style scoped>
.skip-link {
  position: absolute;
  top: -100px;
  left: 16px;
  background: rgb(var(--v-theme-primary));
  color: rgb(var(--v-theme-on-primary));
  padding: 8px 16px;
  border-radius: 8px;
  z-index: 9999;
  font-weight: 600;
  text-decoration: none;
  transition: top 150ms ease-out;
}
.skip-link:focus {
  top: 16px;
  outline: 2px solid rgb(var(--v-theme-on-primary));
  outline-offset: 2px;
}
</style>
