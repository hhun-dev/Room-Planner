<script setup lang="ts">
import SkipLink from '@/components/common/SkipLink.vue'
import AppHeader from '@/components/common/AppHeader.vue'
import AppSidebar from '@/components/common/AppSidebar.vue'
import MobileNavDrawer from '@/components/common/MobileNavDrawer.vue'
</script>

<template>
  <SkipLink />
  <AppHeader />
  <MobileNavDrawer />
  <AppSidebar />
  <v-main
    id="main-content"
    tabindex="-1"
    class="app-main"
  >
    <slot />
  </v-main>
</template>

<style scoped>
.app-main {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}
</style>
