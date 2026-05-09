<script setup lang="ts">
import { useDisplay } from 'vuetify'
import { useUiStore } from '@/stores/ui'
import SidebarBranding from './sidebar/SidebarBranding.vue'
import SidebarNav from './sidebar/SidebarNav.vue'
import SidebarSessionList from './sidebar/SidebarSessionList.vue'
import SidebarUserFooter from './sidebar/SidebarUserFooter.vue'

const ui = useUiStore()
const { smAndDown: isMobile } = useDisplay()
</script>

<template>
  <v-navigation-drawer
    id="app-sidebar-drawer"
    :permanent="!isMobile"
    :temporary="isMobile"
    :model-value="!isMobile ? true : ui.mobileNavOpen"
    width="280"
    location="left"
    aria-label="앱 네비게이션"
    tag="aside"
    @update:model-value="(v: boolean) => isMobile && ui.toggleMobileNav(v)"
  >
    <SidebarBranding :is-mobile="isMobile" />
    <v-divider />
    <SidebarNav />
    <v-divider />
    <SidebarSessionList :is-mobile="isMobile" />

    <template #append>
      <v-divider />
      <SidebarUserFooter />
    </template>
  </v-navigation-drawer>
</template>
