<script setup lang="ts">
import { useDisplay } from 'vuetify'
import { useUiStore } from '@/stores/ui'
import NavMenu from './NavMenu.vue'
import UserBadge from './UserBadge.vue'

const ui = useUiStore()
const { smAndDown: isMobile } = useDisplay()
</script>

<template>
  <v-app-bar
    role="banner"
    color="surface"
    flat
    border
    density="comfortable"
  >
    <v-app-bar-nav-icon
      v-if="isMobile"
      :aria-expanded="ui.mobileNavOpen"
      aria-controls="mobile-nav-drawer"
      aria-label="메뉴 열기"
      @click="ui.toggleMobileNav()"
    />
    <v-app-bar-title class="font-weight-bold">
      Room Planner
    </v-app-bar-title>
    <NavMenu
      v-if="!isMobile"
      class="flex-grow-1 mx-4"
    />
    <template #append>
      <UserBadge />
    </template>
  </v-app-bar>
</template>
