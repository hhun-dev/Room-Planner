<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import AppLayout from '@/layouts/AppLayout.vue'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'

const route = useRoute()
const auth = useAuthStore()
const ui = useUiStore()
const useAppLayout = computed(() => route.meta.layout === 'app')

onMounted(async () => {
  await auth.restoreSession()
})

function onSnackbarChange(id: number, value: boolean): void {
  if (!value) ui.dismissToast(id)
}
</script>

<template>
  <v-app>
    <router-view v-slot="{ Component, route: r }">
      <Transition
        name="route-fade"
        mode="out-in"
      >
        <AppLayout
          v-if="useAppLayout"
          :key="'app-layout'"
        >
          <component
            :is="Component"
            :key="r.fullPath"
          />
        </AppLayout>
        <component
          :is="Component"
          v-else
          :key="r.fullPath"
        />
      </Transition>
    </router-view>

    <v-snackbar
      v-for="t in ui.toasts"
      :key="t.id"
      :model-value="true"
      :color="t.type"
      :timeout="-1"
      location="top right"
      @update:model-value="(v: boolean) => onSnackbarChange(t.id, v)"
    >
      {{ t.message }}
      <template #actions>
        <v-btn
          variant="text"
          icon="mdi-close"
          size="small"
          aria-label="닫기"
          @click="ui.dismissToast(t.id)"
        />
      </template>
    </v-snackbar>
  </v-app>
</template>

<style scoped>
.route-fade-enter-active,
.route-fade-leave-active {
  transition: opacity 200ms ease-out;
}
.route-fade-enter-from,
.route-fade-leave-to {
  opacity: 0;
}
</style>
