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

// 메시지를 텍스트/인용 세그먼트로 분절한다.
// - 사용자 메시지: 마크다운 렌더 금지, HTML escape + 줄바꿈만 허용 (안전한 경로).
// - assistant 메시지: 인용 마커 `[^N]`을 기준으로 split → 텍스트 부분만 marked.parseInline에 통과
//   시키고 인용은 아래 템플릿에서 진짜 Vue <button @click>으로 렌더.
//   블록 요소(목록·헤더)가 필요하면 본문에 인용 마커가 없는 경우에 한해 parse로 떨어뜨린다.
const segments = computed<Segment[]>(() => {
  const raw = props.message.content
  if (isUser.value) {
    return [{ type: 'text', html: escapeHtml(raw).replace(/\n/g, '<br>') }]
  }
  if (!/\[\^\d+\]/.test(raw)) {
    return [{ type: 'text', html: marked.parse(raw, { async: false, breaks: true, gfm: true }) as string }]
  }
  const parts = raw.split(/\[\^(\d+)\]/g)
  const out: Segment[] = []
  for (let i = 0; i < parts.length; i++) {
    if (i % 2 === 0) {
      if (parts[i]) {
        out.push({ type: 'text', html: marked.parseInline(parts[i], { async: false, breaks: true, gfm: true }) as string })
      }
    } else {
      out.push({ type: 'cite', n: parts[i] })
    }
  }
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
      :class="['bubble pa-3', isUser ? 'bubble-user' : 'bubble-assistant']"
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
    </v-card>
  </div>
</template>

<style scoped>
.bubble { max-width: 80%; }
.bubble-content :deep(p:last-child) { margin-bottom: 0; }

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
  /* WCAG AA(4.5:1) 충족용 밝은 블루. var(--v-theme-info) 기본값(#2196F3)은
     다크 배경에서 대비가 경계선이라 명시적으로 더 밝은 톤을 사용. */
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
