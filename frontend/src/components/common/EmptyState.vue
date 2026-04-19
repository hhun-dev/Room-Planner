<script setup lang="ts">
defineProps<{
  icon?: string
  title: string
  description?: string
}>()
</script>

<template>
  <div class="d-flex flex-column align-center justify-center text-center py-12 text-medium-emphasis">
    <v-icon
      :icon="icon ?? 'mdi-inbox-outline'"
      size="64"
      class="mb-3"
    />
    <p class="text-body-1 font-weight-medium mb-1">
      {{ title }}
    </p>
    <p
      v-if="description"
      class="text-body-2"
    >
      {{ description }}
    </p>
    <slot />
  </div>
</template>
