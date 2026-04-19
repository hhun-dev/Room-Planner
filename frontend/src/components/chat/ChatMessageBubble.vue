<script setup lang="ts">
import { computed } from 'vue'
import { marked } from 'marked'
import type { ChatMessageOut } from '@/types/chat'
import { useUiStore } from '@/stores/ui'

const props = defineProps<{ message: ChatMessageOut }>()
const ui = useUiStore()
const isUser = computed(() => props.message.role === 'user')

interface TextSegment { type: 'text'; html: string }
interface CitationSegment { type: 'cite'; n: string }
type Segment = TextSegment | CitationSegment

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
    return [{ type: 'text', html: marked.parse(raw, { async: false }) as string }]
  }
  const parts = raw.split(/\[\^(\d+)\]/g)
  const out: Segment[] = []
  for (let i = 0; i < parts.length; i++) {
    if (i % 2 === 0) {
      if (parts[i]) {
        out.push({ type: 'text', html: marked.parseInline(parts[i], { async: false }) as string })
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
      :color="isUser ? 'primary' : 'surface-variant'"
      :variant="isUser ? 'flat' : 'tonal'"
      rounded="lg"
      class="bubble pa-3"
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
        v-if="!isUser && message.llm"
        class="mt-2 d-flex align-center ga-1"
      >
        <v-chip
          size="x-small"
          variant="tonal"
          color="info"
        >
          {{ message.llm }}
        </v-chip>
        <v-chip
          v-for="c in message.citations"
          :key="c.chunk_id ?? c.marker"
          size="x-small"
          variant="outlined"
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
.citation-marker:hover { opacity: 0.8; }
.citation-marker:focus-visible {
  outline: 2px solid rgb(var(--v-theme-info));
  outline-offset: 2px;
  border-radius: 4px;
}
</style>
