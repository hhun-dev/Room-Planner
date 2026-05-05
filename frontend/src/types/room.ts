// 가구 배치 모델. grid_size=10 고정 (루트 CLAUDE.md §5).

export type FurnitureType = 'chair' | 'desk' | 'bookshelf'
export type Rotation = 0 | 90 | 180 | 270

export interface FurnitureItem {
  id: number
  type: FurnitureType
  anchor: [number, number]   // [x, z] 그리드 좌표
  rotation: Rotation
}
