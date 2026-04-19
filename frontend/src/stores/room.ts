import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { FurnitureItem, FurnitureType, RoomOut } from '@/types/room'
import { roomApi } from '@/api/room'
import { useUiStore } from './ui'

const SAVE_FAIL_THRESHOLD = 3

export const useRoomStore = defineStore('room', () => {
  const room = ref<RoomOut | null>(null)
  const items = ref<FurnitureItem[]>([])
  const occupancy = ref<number[][]>([])
  const selectedType = ref<FurnitureType | null>(null)
  const isLoading = ref(false)
  const isSaving = ref(false)

  let debounceTimer: ReturnType<typeof setTimeout> | null = null
  let nextFurnitureId = 1
  let consecutiveSaveFailures = 0

  const isCellOccupied = computed(() => (x: number, z: number): boolean => {
    return occupancy.value[x]?.[z] === 1
  })

  async function loadRoom(id: number): Promise<void> {
    isLoading.value = true
    try {
      const r = await roomApi.get(id)
      room.value = r
      items.value = [...r.items]
      occupancy.value = r.occupancy.map((col) => [...col])
      nextFurnitureId = r.items.reduce((max, i) => Math.max(max, i.id), 0) + 1
    } finally {
      isLoading.value = false
    }
  }

  function setSelectedType(t: FurnitureType | null): void {
    selectedType.value = t
  }

  function placeAt(x: number, z: number): void {
    if (selectedType.value === null) return
    if (isCellOccupied.value(x, z)) return
    items.value.push({
      id: nextFurnitureId++,
      type: selectedType.value,
      anchor: [x, z],
      rotation: 0,
    })
    occupancy.value[x][z] = 1
    scheduleSave()
  }

  function removeItem(itemId: number): void {
    const idx = items.value.findIndex((i) => i.id === itemId)
    if (idx === -1) return
    const [x, z] = items.value[idx].anchor
    items.value.splice(idx, 1)
    occupancy.value[x][z] = 0
    scheduleSave()
  }

  function scheduleSave(): void {
    if (!room.value) return
    if (debounceTimer) clearTimeout(debounceTimer)
    debounceTimer = setTimeout(() => {
      saveNow().catch(() => { /* saveNow 내부에서 처리됨 */ })
    }, 300)
  }

  function cancelPendingSave(): void {
    if (debounceTimer) {
      clearTimeout(debounceTimer)
      debounceTimer = null
    }
  }

  async function saveNow(): Promise<void> {
    if (!room.value) return
    isSaving.value = true
    try {
      await roomApi.saveLayout(room.value.id, {
        items: items.value,
        occupancy: occupancy.value,
      })
      consecutiveSaveFailures = 0
    } catch (e) {
      consecutiveSaveFailures += 1
      console.warn('Save layout failed', e)
      // 첫 실패는 일시적 네트워크 오류일 수 있으므로 누적 임계치에서만 사용자 고지
      if (consecutiveSaveFailures === SAVE_FAIL_THRESHOLD) {
        useUiStore().pushToast({
          message: '가구 배치 저장이 반복 실패했습니다. 네트워크 또는 로그인 상태를 확인하세요.',
          type: 'warning',
          timeout: 6000,
        })
      }
    } finally {
      isSaving.value = false
    }
  }

  return {
    room,
    items,
    occupancy,
    selectedType,
    isLoading,
    isSaving,
    isCellOccupied,
    loadRoom,
    setSelectedType,
    placeAt,
    removeItem,
    saveLayoutDebounced: scheduleSave,
    saveNow,
    cancelPendingSave,
  }
})
