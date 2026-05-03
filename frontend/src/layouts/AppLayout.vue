<script setup lang="ts">
import { useDisplay } from 'vuetify'
import SkipLink from '@/components/common/SkipLink.vue'
import AppSidebar from '@/components/common/AppSidebar.vue'
import { useUiStore } from '@/stores/ui'

const { smAndDown: isMobile } = useDisplay()
const ui = useUiStore()
</script>

<template>
  <SkipLink />
  <AppSidebar />
  <v-app-bar
    v-if="isMobile"
    elevation="0"
    color="transparent"
    class="mobile-toggle-bar"
    height="48"
  >
    <v-btn
      icon="mdi-menu"
      variant="text"
      :aria-expanded="ui.mobileNavOpen"
      aria-controls="app-sidebar-drawer"
      aria-label="메뉴 열기"
      @click="ui.toggleMobileNav()"
    />
  </v-app-bar>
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
  min-height: 100dvh;
}
.mobile-toggle-bar {
  backdrop-filter: blur(8px);
}
</style>
