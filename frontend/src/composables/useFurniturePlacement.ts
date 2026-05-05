import * as THREE from 'three'
import { onBeforeUnmount, watch, type Ref, type ShallowRef } from 'vue'
import type { FurnitureItem, FurnitureType, Rotation } from '@/types/room'
import { DEFAULT_GRID_CONFIG, gridToWorld } from './useGrid'
import type { ThreeSceneRefs } from './useThreeScene'

export interface FurnitureMeta {
  color: number
  height: number
  size: [number, number]
  icon: string
  label: string
}

// size 는 rotation 0/180 기준 (sx = X 폭, sz = Z 폭). 90/270 회전 시 시각적 폭이 swap 되지만
// Group 자체를 rotate.y 로 돌리므로 build 함수 안에서는 항상 rotation 0 기준으로 그리면 된다.
export const FURNITURE_META: Record<FurnitureType, FurnitureMeta> = {
  chair: { color: 0x4a5d7e, height: 0.9, size: [0.8, 0.8], icon: 'mdi-seat', label: '의자' },
  desk: { color: 0xb08968, height: 0.75, size: [1.8, 0.9], icon: 'mdi-desk', label: '책상' },
  bookshelf: {
    color: 0x8b6f47,
    height: 1.8,
    size: [1.8, 0.5],
    icon: 'mdi-bookshelf',
    label: '책장',
  },
}

const LEG_COLOR = 0x2a2f3a
const SHELF_COLOR = 0x6f5638

export interface FurniturePlacementOptions {
  sceneRefs: ShallowRef<ThreeSceneRefs | null>
  items: Ref<FurnitureItem[]>
}

// Read-only 미리보기. 사용자 입력 이벤트는 바인딩하지 않는다.
// items 가 바뀌면 가구를 재구성하고, OrbitControls 로 회전·줌만 허용.
export function useFurniturePlacement(opts: FurniturePlacementOptions): void {
  let furnitureGroup: THREE.Group | null = null

  function setup(): void {
    const scene = opts.sceneRefs.value?.scene
    if (!scene) return
    furnitureGroup = new THREE.Group()
    furnitureGroup.name = 'furniture'
    scene.add(furnitureGroup)
    rebuild()
  }

  function disposeChild(child: THREE.Object3D): void {
    child.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose()
        const m = o.material
        if (Array.isArray(m)) m.forEach((mm) => mm.dispose())
        else m.dispose()
      }
    })
  }

  function rebuild(): void {
    if (!furnitureGroup) return
    while (furnitureGroup.children.length) {
      const child = furnitureGroup.children.pop()!
      disposeChild(child)
    }
    for (const item of opts.items.value) {
      furnitureGroup.add(buildItem(item))
    }
  }

  // 벽 셀에 놓인 책장의 후판(+Z) / 의자의 등받이(-Z) 가 항상 벽을 향하도록 rotation 을 보정한다.
  // LLM 이 잘못된 회전값을 줘도 "책 넣는 부분이 벽을 보는" 등 비현실적 배치를 막는 안전망.
  // 책상은 대칭이라 보정 대상이 아니다. 모서리(두 벽 동시) 셀은 X 벽을 우선.
  function autoRotateForWall(item: FurnitureItem): Rotation {
    const lastIdx = DEFAULT_GRID_CONFIG.size - 1
    const onWest = item.anchor[0] === 0
    const onEast = item.anchor[0] === lastIdx
    const onSouth = item.anchor[1] === 0
    const onNorth = item.anchor[1] === lastIdx
    if (item.type === 'bookshelf') {
      if (onWest) return 90
      if (onEast) return 270
      if (onSouth) return 180
      if (onNorth) return 0
    }
    if (item.type === 'chair') {
      if (onWest) return 270
      if (onEast) return 90
      if (onSouth) return 0
      if (onNorth) return 180
    }
    return item.rotation
  }

  function buildItem(item: FurnitureItem): THREE.Group {
    const group = new THREE.Group()
    group.userData.itemId = item.id
    if (item.type === 'desk') buildDesk(group, FURNITURE_META.desk.color)
    else if (item.type === 'chair') buildChair(group, FURNITURE_META.chair.color)
    else buildBookshelf(group, FURNITURE_META.bookshelf.color)
    const meta = FURNITURE_META[item.type]
    const rotation = autoRotateForWall(item)
    // 90/270 회전이면 시각적 X·Z 폭이 swap.
    const rotated = rotation === 90 || rotation === 270
    const sxWorld = rotated ? meta.size[1] : meta.size[0]
    const szWorld = rotated ? meta.size[0] : meta.size[1]
    let [wx, wz] = gridToWorld(item.anchor[0], item.anchor[1])
    // 벽 셀에 놓였고 해당 축 폭이 셀 너비 이하면 cell-center 가 아니라 벽 면에 정확히 붙도록 보정.
    const half = DEFAULT_GRID_CONFIG.size / 2
    const lastIdx = DEFAULT_GRID_CONFIG.size - 1
    if (item.anchor[0] === 0 && sxWorld <= DEFAULT_GRID_CONFIG.cellSize) {
      wx = -half + sxWorld / 2
    } else if (item.anchor[0] === lastIdx && sxWorld <= DEFAULT_GRID_CONFIG.cellSize) {
      wx = half - sxWorld / 2
    }
    if (item.anchor[1] === 0 && szWorld <= DEFAULT_GRID_CONFIG.cellSize) {
      wz = -half + szWorld / 2
    } else if (item.anchor[1] === lastIdx && szWorld <= DEFAULT_GRID_CONFIG.cellSize) {
      wz = half - szWorld / 2
    }
    group.position.set(wx, 0, wz)
    group.rotation.y = (rotation * Math.PI) / 180
    return group
  }

  // 책상: 상판 + 다리 4개 (네 모서리에서 살짝 안쪽으로 inset)
  function buildDesk(g: THREE.Group, color: number): void {
    const sx = 1.8
    const sz = 0.9
    const h = 0.75
    const topThk = 0.05
    const top = mesh(new THREE.BoxGeometry(sx, topThk, sz), color, 0.5)
    top.position.y = h - topThk / 2
    g.add(top)
    const legR = 0.035
    const legH = h - topThk
    const inset = 0.08
    const legPositions: Array<[number, number]> = [
      [+sx / 2 - inset, +sz / 2 - inset],
      [+sx / 2 - inset, -sz / 2 + inset],
      [-sx / 2 + inset, +sz / 2 - inset],
      [-sx / 2 + inset, -sz / 2 + inset],
    ]
    for (const [lx, lz] of legPositions) {
      const leg = mesh(new THREE.CylinderGeometry(legR, legR, legH, 12), LEG_COLOR, 0.6)
      leg.position.set(lx, legH / 2, lz)
      g.add(leg)
    }
  }

  // 의자: 좌석 + 등받이 + 다리 4개. 등받이는 rotation 0 기준 -Z 방향
  function buildChair(g: THREE.Group, color: number): void {
    const sx = 0.5
    const sz = 0.5
    const seatY = 0.45
    const seatThk = 0.05
    const seat = mesh(new THREE.BoxGeometry(sx, seatThk, sz), color, 0.6)
    seat.position.y = seatY
    g.add(seat)
    const backH = 0.45
    const backThk = 0.04
    const back = mesh(new THREE.BoxGeometry(sx, backH, backThk), color, 0.6)
    back.position.set(0, seatY + backH / 2, -sz / 2 + backThk / 2)
    g.add(back)
    const legR = 0.025
    const legH = seatY - seatThk / 2
    const legPositions: Array<[number, number]> = [
      [+sx / 2 - 0.05, +sz / 2 - 0.05],
      [+sx / 2 - 0.05, -sz / 2 + 0.05],
      [-sx / 2 + 0.05, +sz / 2 - 0.05],
      [-sx / 2 + 0.05, -sz / 2 + 0.05],
    ]
    for (const [lx, lz] of legPositions) {
      const leg = mesh(new THREE.CylinderGeometry(legR, legR, legH, 10), LEG_COLOR, 0.6)
      leg.position.set(lx, legH / 2, lz)
      g.add(leg)
    }
  }

  // 책장: 좌/우 측판 + 상/하판 + 후판 + 가로 선반 3개. 후판은 rotation 0 기준 +Z (북쪽 벽)
  function buildBookshelf(g: THREE.Group, color: number): void {
    const sx = 1.8
    const sz = 0.5
    const h = 1.8
    const panelThk = 0.04
    const leftSide = mesh(new THREE.BoxGeometry(panelThk, h, sz), color, 0.55)
    leftSide.position.set(-sx / 2 + panelThk / 2, h / 2, 0)
    g.add(leftSide)
    const rightSide = mesh(new THREE.BoxGeometry(panelThk, h, sz), color, 0.55)
    rightSide.position.set(sx / 2 - panelThk / 2, h / 2, 0)
    g.add(rightSide)
    const back = mesh(new THREE.BoxGeometry(sx, h, panelThk), color, 0.65)
    back.position.set(0, h / 2, sz / 2 - panelThk / 2)
    g.add(back)
    const topBottomLen = sx - panelThk * 2
    const bottom = mesh(new THREE.BoxGeometry(topBottomLen, panelThk, sz), color, 0.55)
    bottom.position.set(0, panelThk / 2, 0)
    g.add(bottom)
    const topPanel = mesh(new THREE.BoxGeometry(topBottomLen, panelThk, sz), color, 0.55)
    topPanel.position.set(0, h - panelThk / 2, 0)
    g.add(topPanel)
    const innerH = h - panelThk * 2
    const shelfThk = 0.03
    for (let i = 1; i <= 3; i++) {
      const shelf = mesh(
        new THREE.BoxGeometry(topBottomLen, shelfThk, sz - panelThk * 2),
        SHELF_COLOR,
        0.6,
      )
      shelf.position.set(0, panelThk + (innerH * i) / 4, 0)
      g.add(shelf)
    }
  }

  function mesh(geom: THREE.BufferGeometry, color: number, roughness: number): THREE.Mesh {
    const mat = new THREE.MeshStandardMaterial({ color, roughness })
    const m = new THREE.Mesh(geom, mat)
    m.castShadow = true
    m.receiveShadow = true
    return m
  }

  function teardown(): void {
    if (!furnitureGroup) return
    while (furnitureGroup.children.length) {
      const c = furnitureGroup.children.pop()!
      disposeChild(c)
    }
    furnitureGroup.parent?.remove(furnitureGroup)
    furnitureGroup = null
  }

  watch(opts.sceneRefs, (v) => {
    if (v) setup()
  })
  watch(opts.items, () => rebuild(), { deep: true })
  onBeforeUnmount(teardown)
}
