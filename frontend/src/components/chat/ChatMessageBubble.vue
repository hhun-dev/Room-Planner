<script setup lang="ts">
import { computed } from 'vue'
import { marked } from 'marked'
import type { ChatMessageOut, Segment } from '@/types/chat'
import { useUiStore } from '@/stores/ui'

const props = defineProps<{ message: ChatMessageOut }>()
const ui = useUiStore()
const isUser = computed(() => props.message.role === 'user')

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

// 인용 마커와 코드펜스(```) 는 marked 가 변형하지 않도록 PUA(Private Use Area) 코드포인트로
// 치환했다가 결과 HTML 에서 다시 분리·복원한다. CITE 와 FENCE 는 별도 코드포인트로 충돌 방지.
const CITE_OPEN = String.fromCharCode(0xE000)
const CITE_CLOSE = String.fromCharCode(0xE001)
const FENCE_OPEN = String.fromCharCode(0xE002)
const FENCE_CLOSE = String.fromCharCode(0xE003)

// LLM 응답이 단일 줄바꿈만 사용해도 단락 사이 여백이 보이도록, 코드 블록 밖 단일 \n 을
// \n\n 으로 확장해 marked 가 새 paragraph 로 처리하게 만든다. 코드 블록은 그대로 보존.
function expandParagraphs(s: string): string {
  const fences: string[] = []
  const masked = s.replace(/```[\s\S]*?```/g, (m) => {
    fences.push(m)
    return `${FENCE_OPEN}${fences.length - 1}${FENCE_CLOSE}`
  })
  const expanded = masked.replace(/([^\n])\n(?!\n)/g, '$1\n\n')
  return expanded.replace(
    new RegExp(`${FENCE_OPEN}(\\d+)${FENCE_CLOSE}`, 'g'),
    (_, i) => fences[Number(i)] ?? '',
  )
}

const segments = computed<Segment[]>(() => {
  const raw = props.message.content
  if (isUser.value) {
    return [{ type: 'text', html: escapeHtml(raw).replace(/\n/g, '<br>') }]
  }
  const expanded = expandParagraphs(raw)
  const replaced = expanded.replace(/\[\^(\d+)\]/g, (_m, n: string) => `${CITE_OPEN}${n}${CITE_CLOSE}`)
  const html = marked.parse(replaced, { async: false, breaks: true, gfm: true }) as string
  const out: Segment[] = []
  // matchAll 로 순회 — 전역 RegExp lastIndex 변경(side effect) 없이 처리.
  const tokenRe = new RegExp(`${CITE_OPEN}(\\d+)${CITE_CLOSE}`, 'g')
  let lastIdx = 0
  for (const m of html.matchAll(tokenRe)) {
    const idx = m.index ?? 0
    if (idx > lastIdx) out.push({ type: 'text', html: html.slice(lastIdx, idx) })
    out.push({ type: 'cite', n: m[1] })
    lastIdx = idx + m[0].length
  }
  if (lastIdx < html.length) out.push({ type: 'text', html: html.slice(lastIdx) })
  return out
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

/* AI 말풍선 — 페이지 블랙 위에서 또렷이 떠보이도록 명시 배경 + 윤곽 + 밝은 텍스트. */
.bubble-assistant {
  background-color: #1f1f23 !important;
  border: 1px solid rgba(255, 255, 255, 0.14);
  color: #f1f3f5;
}
.bubble-assistant .bubble-content,
.bubble-assistant .bubble-content :deep(p),
.bubble-assistant .bubble-content :deep(li),
.bubble-assistant .bubble-content :deep(strong),
.bubble-assistant .bubble-content :deep(em) {
  color: #f1f3f5;
}
.bubble-assistant .bubble-content :deep(code) {
  background-color: rgba(255, 255, 255, 0.08);
  padding: 0 4px;
  border-radius: 3px;
  color: #f1f3f5;
}
.bubble-assistant .bubble-content :deep(a) {
  color: #80c8ff;
}

/* 사용자 말풍선 — primary 색 위에 흰 텍스트가 자동 매핑되지만 명시. */
.bubble-user {
  color: #ffffff;
}
.bubble-user .bubble-content :deep(*) {
  color: inherit;
}

/* citation chip — 기본 outlined 는 다크에서 흐릿하므로 윤곽·텍스트를 진하게. */
.citation-chip :deep(.v-chip__content) {
  color: #e6e8eb;
}
.citation-chip {
  border-color: rgba(255, 255, 255, 0.35) !important;
}

.citation-marker {
  background: transparent;
  border: none;
  /* WCAG AA(4.5:1) 충족용 밝은 블루. var(--v-theme-info) 기본값(#2196F3) 은 다크에서 대비 경계라
     명시적으로 더 밝은 톤을 사용. */
  color: #80c8ff;
  text-decoration: underline;
  cursor: pointer;
  padding: 0 2px;
  font-weight: 600;
  font-size: 0.9em;
}
.citation-marker:hover { color: #b0deff; }
.citation-marker:focus-visible {
  outline: 2px solid #80c8ff;
  outline-offset: 2px;
  border-radius: 4px;
}
</style>
