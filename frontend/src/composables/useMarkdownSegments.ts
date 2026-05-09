import { computed, type ComputedRef, type Ref } from 'vue'
import { marked } from 'marked'
import type { Segment } from '@/types/chat'

// 인용 마커와 코드펜스(```) 는 marked 가 변형하지 않도록 PUA(Private Use Area) 코드포인트로
// 치환했다가 결과 HTML 에서 다시 분리·복원한다. CITE 와 FENCE 는 별도 코드포인트로 충돌 방지.
const CITE_OPEN = String.fromCharCode(0xE000)
const CITE_CLOSE = String.fromCharCode(0xE001)
const FENCE_OPEN = String.fromCharCode(0xE002)
const FENCE_CLOSE = String.fromCharCode(0xE003)

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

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

export function useMarkdownSegments(
  content: Ref<string>,
  isUser: Ref<boolean>,
): ComputedRef<Segment[]> {
  return computed<Segment[]>(() => {
    const raw = content.value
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
}
