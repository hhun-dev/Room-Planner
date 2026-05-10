import { createPinia, type PiniaPluginContext } from 'pinia'

// setup store는 옵션 store와 달리 $reset 이 자동 제공되지 않는다.
// 각 store 가 reset() 을 정의했다면 $reset alias 로 노출하고,
// resetUserScopedStores() 호출 시 일괄 리셋할 수 있도록 등록해 둔다.

type Resettable = { $id: string; $reset: () => void }

const resettableStores = new Set<Resettable>()

export const pinia = createPinia()

pinia.use(({ store }: PiniaPluginContext) => {
  const userReset = (store as unknown as { reset?: unknown }).reset
  if (typeof userReset !== 'function') return
  store.$reset = userReset as () => void
  resettableStores.add(store as unknown as Resettable)
})

// 로그아웃 등 사용자 경계 전환 시 호출. exceptIds 에 든 store 는 건너뛴다.
export function resetUserScopedStores(exceptIds: string[] = []): void {
  const skip = new Set(exceptIds)
  for (const store of resettableStores) {
    if (skip.has(store.$id)) continue
    store.$reset()
  }
}
