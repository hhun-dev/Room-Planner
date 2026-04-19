import { GRID_SIZE } from '@/utils/constants'

export interface GridConfig {
  size: number
  cellSize: number
  origin: [number, number]
}

export const DEFAULT_GRID_CONFIG: GridConfig = {
  size: GRID_SIZE,
  cellSize: 1,
  origin: [-GRID_SIZE / 2, -GRID_SIZE / 2],
}

export function gridToWorld(
  x: number,
  z: number,
  cfg: GridConfig = DEFAULT_GRID_CONFIG,
): [number, number] {
  return [
    cfg.origin[0] + (x + 0.5) * cfg.cellSize,
    cfg.origin[1] + (z + 0.5) * cfg.cellSize,
  ]
}

export function worldToGrid(
  wx: number,
  wz: number,
  cfg: GridConfig = DEFAULT_GRID_CONFIG,
): [number, number] {
  return [
    Math.floor((wx - cfg.origin[0]) / cfg.cellSize),
    Math.floor((wz - cfg.origin[1]) / cfg.cellSize),
  ]
}

export function isInBounds(
  x: number,
  z: number,
  cfg: GridConfig = DEFAULT_GRID_CONFIG,
): boolean {
  return x >= 0 && x < cfg.size && z >= 0 && z < cfg.size
}

export function emptyOccupancy(size: number = GRID_SIZE): number[][] {
  return Array.from({ length: size }, () => Array<number>(size).fill(0))
}
