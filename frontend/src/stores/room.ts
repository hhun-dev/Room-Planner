import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { FurnitureItem, FurnitureType, Rotation } from '@/types/room'
import { GRID_SIZE } from '@/utils/constants'

// 사용자 인터랙션 없이 AI 응답으로만 가구가 들어온다 (Read-only).
// chat store 가 SSE final.layout.items 를 받아 applyLayout 으로 주입.

const ALLOWED_TYPES: ReadonlyArray<FurnitureType> = ['chair', 'desk', 'bookshelf']
const ALLOWED_ROTATIONS: ReadonlyArray<Rotation> = [0, 90, 180, 270]

function emptyOccupancy(): number[][] {
  return Array.from({ length: GRID_SIZE }, () => Array<number>(GRID_SIZE).fill(0))
}

// LLM 응답은 신뢰할 수 없으므로 한 항목씩 런타임 검증 후 통과시킨다.
// 형식이 어긋나거나 좌표가 그리드 범위를 벗어나면 silently skip — 데모 단순화.
function normalizeItem(raw: unknown, fallbackId: number): FurnitureItem | null {
  if (typeof raw !== 'object' || raw === null) return null
  const obj = raw as Record<string, unknown>
  if (!ALLOWED_TYPES.includes(obj.type as FurnitureType)) return null

  const a = obj.anchor
  if (!Array.isArray(a) || a.length !== 2) return null
  const [x, z] = a
  if (
    typeof x !== 'number' || typeof z !== 'number' ||
    !Number.isInteger(x) || !Number.isInteger(z) ||
    x < 0 || x >= GRID_SIZE || z < 0 || z >= GRID_SIZE
  ) return null

  const rotation: Rotation = ALLOWED_ROTATIONS.includes(obj.rotation as Rotation)
    ? (obj.rotation as Rotation)
    : 0
  const id = typeof obj.id === 'number' && Number.isInteger(obj.id) ? obj.id : fallbackId

  return { id, type: obj.type as FurnitureType, anchor: [x, z], rotation }
}

export const useRoomStore = defineStore('room', () => {
  const items = ref<FurnitureItem[]>([])
  const occupancy = ref<number[][]>(emptyOccupancy())
  const isOverlayOpen = ref(false)

  // AI 응답에서 받은 가구 배치를 통째로 교체. 잘못된 항목은 검증에서 떨어진다.
  function applyLayout(rawItems: unknown[]): void {
    const valid: FurnitureItem[] = []
    const occ = emptyOccupancy()
    let nextId = 1
    for (const raw of rawItems) {
      const item = normalizeItem(raw, nextId++)
      if (!item) continue
      // 같은 셀이 이미 점유된 경우는 첫 번째 항목만 두고 나머지 skip.
      if (occ[item.anchor[0]][item.anchor[1]] === 1) continue
      occ[item.anchor[0]][item.anchor[1]] = 1
      valid.push(item)
    }
    items.value = valid
    occupancy.value = occ
  }

  function openOverlay(): void {
    isOverlayOpen.value = true
  }

  function closeOverlay(): void {
    isOverlayOpen.value = false
  }

  function reset(): void {
    items.value = []
    occupancy.value = emptyOccupancy()
    isOverlayOpen.value = false
  }

  return { items, occupancy, isOverlayOpen, applyLayout, openOverlay, closeOverlay, reset }
})
