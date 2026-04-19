import { defineStore } from 'pinia'
import { ref } from 'vue'

export type ToastType = 'success' | 'error' | 'info' | 'warning'

export interface Toast {
  id: number
  message: string
  type: ToastType
  timeout: number
}

export interface CitationFocus {
  messageId: number
  marker: string
}

export interface ToastInput {
  message: string
  type?: ToastType
  timeout?: number
}

export const useUiStore = defineStore('ui', () => {
  const mobileNavOpen = ref(false)
  const sidebarCollapsed = ref(false)
  const citationPanelOpen = ref(false)
  const citationFocus = ref<CitationFocus | null>(null)
  const toasts = ref<Toast[]>([])
  let toastSeq = 0

  function toggleMobileNav(val?: boolean): void {
    mobileNavOpen.value = typeof val === 'boolean' ? val : !mobileNavOpen.value
  }

  function toggleSidebar(val?: boolean): void {
    sidebarCollapsed.value = typeof val === 'boolean' ? val : !sidebarCollapsed.value
  }

  function pushToast(input: ToastInput): number {
    const id = ++toastSeq
    const type = input.type ?? 'info'
    const toast: Toast = {
      id,
      message: input.message,
      type,
      timeout: input.timeout ?? (type === 'error' ? 5000 : 3500),
    }
    toasts.value.push(toast)
    if (toast.timeout > 0) {
      setTimeout(() => dismissToast(id), toast.timeout)
    }
    return id
  }

  function dismissToast(id: number): void {
    toasts.value = toasts.value.filter((t) => t.id !== id)
  }

  function openCitation(messageId: number, marker: string): void {
    citationFocus.value = { messageId, marker }
    citationPanelOpen.value = true
  }

  function closeCitation(): void {
    citationPanelOpen.value = false
    citationFocus.value = null
  }

  return {
    mobileNavOpen,
    sidebarCollapsed,
    citationPanelOpen,
    citationFocus,
    toasts,
    toggleMobileNav,
    toggleSidebar,
    pushToast,
    dismissToast,
    openCitation,
    closeCitation,
  }
})
