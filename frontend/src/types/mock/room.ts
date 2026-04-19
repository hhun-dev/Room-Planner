import type { FurnitureItem, RoomOut, RoomTemplate } from '../room'
import { GRID_SIZE } from '../../utils/constants'

function emptyOccupancy(): number[][] {
  return Array.from({ length: GRID_SIZE }, () => Array<number>(GRID_SIZE).fill(0))
}

function place(
  occupancy: number[][],
  items: FurnitureItem[],
  item: FurnitureItem,
  size: [number, number],
): void {
  items.push(item)
  const [w, h] = size
  for (let dx = 0; dx < w; dx++) {
    for (let dz = 0; dz < h; dz++) {
      const x = item.anchor[0] + dx
      const z = item.anchor[1] + dz
      if (x >= 0 && x < GRID_SIZE && z >= 0 && z < GRID_SIZE) {
        occupancy[x][z] = 1
      }
    }
  }
}

function daysAgoISO(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() - days)
  d.setHours(9, 0, 0, 0)
  return d.toISOString()
}

function mkRoom(
  id: number,
  name: string,
  template: RoomTemplate,
  items: FurnitureItem[],
  occupancy: number[][],
  daysAgo: number,
): RoomOut {
  return {
    id,
    user_id: 1,
    name,
    template,
    grid_size: GRID_SIZE,
    items,
    occupancy,
    created_at: daysAgoISO(daysAgo),
    updated_at: daysAgoISO(Math.max(0, daysAgo - 2)),
  }
}

// Room 1 — 정사각
const room1Items: FurnitureItem[] = []
const room1Occ = emptyOccupancy()
place(room1Occ, room1Items, { id: 1, type: 'desk', anchor: [1, 1], rotation: 0 }, [2, 1])
place(room1Occ, room1Items, { id: 2, type: 'chair', anchor: [1, 3], rotation: 0 }, [1, 1])
place(room1Occ, room1Items, { id: 3, type: 'bookshelf', anchor: [7, 0], rotation: 0 }, [2, 1])

// Room 2 — 직사각
const room2Items: FurnitureItem[] = []
const room2Occ = emptyOccupancy()
place(room2Occ, room2Items, { id: 10, type: 'desk', anchor: [2, 2], rotation: 90 }, [1, 2])
place(room2Occ, room2Items, { id: 11, type: 'chair', anchor: [3, 3], rotation: 0 }, [1, 1])
place(room2Occ, room2Items, { id: 12, type: 'bookshelf', anchor: [0, 7], rotation: 0 }, [3, 1])
place(room2Occ, room2Items, { id: 13, type: 'chair', anchor: [6, 5], rotation: 180 }, [1, 1])

// Room 3 — L자
const room3Items: FurnitureItem[] = []
const room3Occ = emptyOccupancy()
place(room3Occ, room3Items, { id: 20, type: 'desk', anchor: [0, 0], rotation: 0 }, [2, 1])
place(room3Occ, room3Items, { id: 21, type: 'chair', anchor: [0, 2], rotation: 0 }, [1, 1])
place(room3Occ, room3Items, { id: 22, type: 'bookshelf', anchor: [5, 5], rotation: 0 }, [3, 1])

export const mockRooms: RoomOut[] = [
  mkRoom(1, '거실 (정사각 10×10)', 'square', room1Items, room1Occ, 7),
  mkRoom(2, '침실 (직사각 12×8)', 'rectangle', room2Items, room2Occ, 5),
  mkRoom(3, '서재 (L자)', 'l_shape', room3Items, room3Occ, 3),
]

export const mockDefaultRoomId = 1
