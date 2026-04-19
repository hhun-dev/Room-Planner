// 백엔드 schemas/room.py 미러. grid_size=10 invariant는 루트 CLAUDE.md §5 참조.

export type FurnitureType = 'chair' | 'desk' | 'bookshelf'
export type RoomTemplate = 'square' | 'rectangle' | 'l_shape'
export type Rotation = 0 | 90 | 180 | 270

export interface FurnitureItem {
  id: number
  type: FurnitureType
  anchor: [number, number]   // [x, z] 그리드 좌표
  rotation: Rotation
}

export interface RoomOut {
  id: number
  user_id: number
  name: string
  template: RoomTemplate
  grid_size: number
  items: FurnitureItem[]
  occupancy: number[][]       // grid_size x grid_size, 0|1
  created_at: string
  updated_at: string | null
}

export interface LayoutIn {
  items: FurnitureItem[]
  occupancy: number[][]
}
