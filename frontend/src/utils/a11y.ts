// 포커스 트랩 / focusable 열거. Vuetify 기본 기능이 커버하지 못하는 예외 상황 용.

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
  '[contenteditable="true"]',
].join(',')

export function getFocusable(root: HTMLElement): HTMLElement[] {
  const nodes = root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
  const list: HTMLElement[] = []
  nodes.forEach((el) => {
    if (el.offsetParent === null && el.tagName !== 'BODY') return
    if (el.getAttribute('aria-hidden') === 'true') return
    list.push(el)
  })
  return list
}

export function handleFocusTrap(root: HTMLElement, event: KeyboardEvent): void {
  if (event.key !== 'Tab') return
  const focusable = getFocusable(root)
  if (focusable.length === 0) {
    event.preventDefault()
    return
  }
  const first = focusable[0]
  const last = focusable[focusable.length - 1]
  const active = document.activeElement as HTMLElement | null

  if (event.shiftKey && (active === first || active === root)) {
    last.focus()
    event.preventDefault()
    return
  }
  if (!event.shiftKey && active === last) {
    first.focus()
    event.preventDefault()
  }
}

export function focusHeadingOnNavigate(selector = 'h1[tabindex="-1"]'): void {
  // 라우트 전환 후 h1에 focus → 스크린리더가 새 페이지 제목 읽음.
  queueMicrotask(() => {
    const h = document.querySelector<HTMLElement>(selector)
    h?.focus()
  })
}
