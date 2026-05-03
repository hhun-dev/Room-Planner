<script setup lang="ts">
import type { ChatSessionOut } from '@/types/chat'
import { formatRelativeTime } from '@/utils/format'

defineProps<{
  session: ChatSessionOut
  active: boolean
}>()
defineEmits<{ select: [] }>()
</script>

<template>
  <v-list-item
    :active="active"
    color="primary"
    class="session-item"
    :title="session.title"
    :subtitle="formatRelativeTime(session.created_at)"
    lines="two"
    @click="$emit('select')"
  >
    <template #append>
      <v-chip
        size="x-small"
        variant="tonal"
        :color="session.llm_provider === 'openai' ? 'primary' : 'info'"
      >
        {{ session.llm_provider }}
      </v-chip>
    </template>
  </v-list-item>
</template>

<style scoped>
.session-item :deep(.v-list-item-title) {
  font-weight: 500;
}
</style>
