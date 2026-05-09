<script setup lang="ts">
import { computed } from 'vue'
import type { ChatMessageOut } from '@/types/chat'
import { useUiStore } from '@/stores/ui'
import { useMarkdownSegments } from '@/composables/useMarkdownSegments'

const props = defineProps<{ message: ChatMessageOut }>()
const ui = useUiStore()
const isUser = computed(() => props.message.role === 'user')
const content = computed(() => props.message.content)
const segments = useMarkdownSegments(content, isUser)

const tokenInfo = computed(() => {
  const prompt = props.message.prompt_tokens
  if (prompt == null) return null
  const cached = props.message.cached_tokens ?? 0
  const ratio = prompt > 0 ? Math.round((100 * cached) / prompt) : 0
  return { prompt, cached, ratio }
})

function openCitation(n: string): void {
  ui.openCitation(props.message.id, `[^${n}]`)
}
</script>

<template>
  <div :class="['d-flex mb-3', isUser ? 'justify-end' : 'justify-start']">
    <v-card
      :color="isUser ? 'primary' : undefined"
      variant="flat"
      rounded="lg"
      :class="['bubble pa-5', isUser ? 'bubble-user' : 'bubble-assistant']"
    >
      <div class="bubble-content">
        <template
          v-for="(seg, i) in segments"
          :key="i"
        >
          <span
            v-if="seg.type === 'text'"
            v-html="seg.html"
          />
          <button
            v-else
            type="button"
            class="citation-marker"
            :aria-label="`인용 ${seg.n} 열기`"
            @click="openCitation(seg.n)"
            v-text="`[${seg.n}]`"
          />
        </template>
      </div>
      <div
        v-if="!isUser && message.citations.length > 0"
        class="mt-2 d-flex align-center ga-1 flex-wrap"
      >
        <v-chip
          v-for="c in message.citations"
          :key="c.chunk_id ?? c.marker"
          size="x-small"
          variant="outlined"
          class="citation-chip"
        >
          {{ c.marker }} {{ c.document_title }}
        </v-chip>
      </div>
      <div
        v-else-if="!isUser"
        class="mt-2"
      >
        <v-chip
          size="x-small"
          color="warning"
          variant="tonal"
          prepend-icon="mdi-information-outline"
          class="no-citation-chip"
        >
          참고 문서 없음 — 일반 지식 응답
        </v-chip>
      </div>
      <div
        v-if="!isUser && tokenInfo"
        class="mt-1 text-caption text-medium-emphasis"
      >
        토큰 {{ tokenInfo.prompt }} · 캐시 {{ tokenInfo.cached }} · 적중률 {{ tokenInfo.ratio }}%
      </div>
    </v-card>
  </div>
</template>

<style scoped>
.bubble {
  max-width: 80%;
  /* 긴 URL·단어가 들어와도 버블 폭을 넘지 않도록 잘라 wrap 한다. */
  min-width: 0;
}
.bubble-content {
  word-break: break-word;
  overflow-wrap: anywhere;
}
/* 단락 사이 여백. expandParagraphs 가 단일 \n 을 \n\n 으로 확장해 p 가 여러 개 만들어진다. */
.bubble-content :deep(p) { margin: 0 0 0.75em 0; }
.bubble-content :deep(p:last-child) { margin-bottom: 0; }
.bubble-content :deep(ul),
.bubble-content :deep(ol) { padding-left: 1.5em; margin: 0 0 0.75em 0; }
.bubble-content :deep(pre) {
  white-space: pre-wrap;
  word-break: break-word;
  overflow-x: auto;
}
.bubble-content :deep(table) {
  display: block;
  max-width: 100%;
  overflow-x: auto;
}

/* AI 말풍선 — 페이지 블랙 위에서 또렷이 떠보이도록 surface-variant + surface-light 윤곽으로 떠 보이게. */
.bubble-assistant {
  background-color: rgb(var(--v-theme-surface-variant)) !important;
  border: 1px solid rgb(var(--v-theme-surface-light));
  color: rgb(var(--v-theme-on-surface));
}
.bubble-assistant .bubble-content,
.bubble-assistant .bubble-content :deep(p),
.bubble-assistant .bubble-content :deep(li),
.bubble-assistant .bubble-content :deep(strong),
.bubble-assistant .bubble-content :deep(em) {
  color: rgb(var(--v-theme-on-surface));
}
.bubble-assistant .bubble-content :deep(code) {
  background-color: rgb(var(--v-theme-surface-light));
  padding: 0 4px;
  border-radius: 3px;
  color: rgb(var(--v-theme-on-surface));
}
.bubble-assistant .bubble-content :deep(a) {
  color: rgb(var(--v-theme-info));
}

/* 사용자 말풍선 — v-card :color="primary" 의 on-primary 자동 매핑에 위임. */
.bubble-user .bubble-content :deep(*) {
  color: inherit;
}

/* citation chip — 기본 outlined 는 다크에서 흐릿하므로 윤곽·텍스트를 토큰으로 진하게. */
.citation-chip :deep(.v-chip__content) {
  color: rgb(var(--v-theme-on-surface));
}
.citation-chip {
  border-color: rgb(var(--v-theme-surface-light)) !important;
}

.citation-marker {
  background: transparent;
  border: none;
  color: rgb(var(--v-theme-info));
  text-decoration: underline;
  cursor: pointer;
  padding: 0 2px;
  font-weight: 600;
  font-size: 0.9em;
}
.citation-marker:hover { filter: brightness(1.15); }
.citation-marker:focus-visible {
  outline: 2px solid rgb(var(--v-theme-info));
  outline-offset: 2px;
  border-radius: 4px;
}
</style>
