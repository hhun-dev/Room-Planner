import { onBeforeUnmount, readonly, ref, watch, type DeepReadonly, type Ref } from 'vue'

export interface InfiniteScrollOptions {
  sentinel: Ref<HTMLElement | null>
  hasMore: Ref<boolean>
  onLoadMore: () => Promise<void>
  root?: Ref<HTMLElement | null>
  threshold?: number
  rootMargin?: string
}

export interface InfiniteScrollHelpers {
  isLoading: DeepReadonly<Ref<boolean>>
}

export function useInfiniteScroll(opts: InfiniteScrollOptions): InfiniteScrollHelpers {
  const isLoading = ref(false)
  let observer: IntersectionObserver | null = null

  function disconnect(): void {
    observer?.disconnect()
    observer = null
  }

  function connect(): void {
    const target = opts.sentinel.value
    if (!target) return
    observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        if (!entry?.isIntersecting) return
        if (isLoading.value || !opts.hasMore.value) return
        isLoading.value = true
        opts.onLoadMore()
          .catch(() => { /* 호출자가 toast 등으로 처리 */ })
          .finally(() => { isLoading.value = false })
      },
      {
        root: opts.root?.value ?? null,
        threshold: opts.threshold ?? 0.1,
        rootMargin: opts.rootMargin ?? '100px',
      },
    )
    observer.observe(target)
  }

  watch(opts.sentinel, (el) => {
    disconnect()
    if (el) connect()
  })

  onBeforeUnmount(disconnect)

  return { isLoading: readonly(isLoading) }
}
