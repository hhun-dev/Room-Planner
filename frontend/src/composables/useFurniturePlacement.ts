import * as THREE from 'three'
import { onBeforeUnmount, watch, type Ref, type ShallowRef } from 'vue'
import type { FurnitureItem, FurnitureType } from '@/types/room'
import { DEFAULT_GRID_CONFIG, gridToWorld, isInBounds, worldToGrid } from './useGrid'
import type { ThreeSceneRefs } from './useThreeScene'

export interface FurnitureMeta {
  color: number
  height: number
  size: [number, number]
  icon: string
  label: string
}

export const FURNITURE_META: Record<FurnitureType, FurnitureMeta> = {
  chair: { color: 0x7b5cff, height: 0.9, size: [0.8, 0.8], icon: 'mdi-seat', label: '의자' },
  desk: { color: 0xd29922, height: 0.75, size: [1.8, 0.9], icon: 'mdi-desk', label: '책상' },
  bookshelf: {
    color: 0x3fb950,
    height: 1.8,
    size: [1.8, 0.5],
    icon: 'mdi-bookshelf',
    label: '책장',
  },
}

export interface FurniturePlacementOptions {
  container: Ref<HTMLElement | null>
  sceneRefs: ShallowRef<ThreeSceneRefs | null>
  items: Ref<FurnitureItem[]>
  selectedType: Ref<FurnitureType | null>
  isCellOccupied: (x: number, z: number) => boolean
  onPlace: (x: number, z: number) => void
  onRemove: (itemId: number) => void
}

export function useFurniturePlacement(opts: FurniturePlacementOptions): void {
  let furnitureGroup: THREE.Group | null = null
  let hoverCell: THREE.Mesh | null = null
  const raycaster = new THREE.Raycaster()
  const mouse = new THREE.Vector2()

  function setup(): void {
    const scene = opts.sceneRefs.value?.scene
    if (!scene) return
    furnitureGroup = new THREE.Group()
    furnitureGroup.name = 'furniture'
    scene.add(furnitureGroup)

    const cs = DEFAULT_GRID_CONFIG.cellSize * 0.95
    const hoverGeom = new THREE.PlaneGeometry(cs, cs)
    const hoverMat = new THREE.MeshBasicMaterial({
      color: 0x7b5cff,
      transparent: true,
      opacity: 0.3,
      side: THREE.DoubleSide,
    })
    hoverCell = new THREE.Mesh(hoverGeom, hoverMat)
    hoverCell.rotation.x = -Math.PI / 2
    hoverCell.position.y = 0.02
    hoverCell.visible = false
    scene.add(hoverCell)

    rebuild()
    const el = opts.container.value
    if (el) {
      el.addEventListener('pointermove', onPointerMove)
      el.addEventListener('click', onClick)
      el.addEventListener('pointerleave', onPointerLeave)
    }
  }

  function rebuild(): void {
    if (!furnitureGroup) return
    while (furnitureGroup.children.length) {
      const child = furnitureGroup.children.pop()
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose()
        if (!Array.isArray(child.material)) child.material.dispose()
      }
    }
    for (const item of opts.items.value) {
      furnitureGroup.add(buildMesh(item))
    }
  }

  function buildMesh(item: FurnitureItem): THREE.Mesh {
    const meta = FURNITURE_META[item.type]
    const [sx, sz] = meta.size
    const geom = new THREE.BoxGeometry(sx, meta.height, sz)
    const mat = new THREE.MeshStandardMaterial({ color: meta.color, roughness: 0.45 })
    const mesh = new THREE.Mesh(geom, mat)
    const [wx, wz] = gridToWorld(item.anchor[0], item.anchor[1])
    mesh.position.set(wx, meta.height / 2, wz)
    mesh.rotation.y = (item.rotation * Math.PI) / 180
    mesh.userData.itemId = item.id
    return mesh
  }

  function updateMouse(e: PointerEvent | MouseEvent): boolean {
    const el = opts.container.value
    if (!el) return false
    const rect = el.getBoundingClientRect()
    mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
    mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1
    return true
  }

  function onPointerMove(e: PointerEvent): void {
    if (!updateMouse(e)) return
    if (!hoverCell || !opts.sceneRefs.value) return
    const { camera, floor } = opts.sceneRefs.value
    if (!opts.selectedType.value) {
      hoverCell.visible = false
      return
    }
    raycaster.setFromCamera(mouse, camera)
    const hits = raycaster.intersectObject(floor)
    if (hits.length === 0) {
      hoverCell.visible = false
      return
    }
    const p = hits[0].point
    const [gx, gz] = worldToGrid(p.x, p.z)
    if (!isInBounds(gx, gz) || opts.isCellOccupied(gx, gz)) {
      hoverCell.visible = false
      return
    }
    const [wx, wz] = gridToWorld(gx, gz)
    hoverCell.position.set(wx, 0.02, wz)
    hoverCell.visible = true
  }

  function onPointerLeave(): void {
    if (hoverCell) hoverCell.visible = false
  }

  function onClick(e: MouseEvent): void {
    if (!updateMouse(e) || !opts.sceneRefs.value || !furnitureGroup) return
    const { camera, floor } = opts.sceneRefs.value
    raycaster.setFromCamera(mouse, camera)

    // 1) 가구 클릭 → 제거
    const fHits = raycaster.intersectObjects(furnitureGroup.children, false)
    if (fHits.length > 0) {
      const id = fHits[0].object.userData.itemId
      if (typeof id === 'number') {
        opts.onRemove(id)
        return
      }
    }
    // 2) 빈 셀 + 선택된 가구 있음 → 배치
    if (!opts.selectedType.value) return
    const hits = raycaster.intersectObject(floor)
    if (hits.length === 0) return
    const p = hits[0].point
    const [gx, gz] = worldToGrid(p.x, p.z)
    if (!isInBounds(gx, gz) || opts.isCellOccupied(gx, gz)) return
    opts.onPlace(gx, gz)
  }

  function teardown(): void {
    const el = opts.container.value
    if (el) {
      el.removeEventListener('pointermove', onPointerMove)
      el.removeEventListener('click', onClick)
      el.removeEventListener('pointerleave', onPointerLeave)
    }
    if (furnitureGroup) {
      while (furnitureGroup.children.length) {
        const c = furnitureGroup.children.pop()
        if (c instanceof THREE.Mesh) {
          c.geometry.dispose()
          if (!Array.isArray(c.material)) c.material.dispose()
        }
      }
      furnitureGroup.parent?.remove(furnitureGroup)
      furnitureGroup = null
    }
    if (hoverCell) {
      hoverCell.geometry.dispose()
      if (!Array.isArray(hoverCell.material)) hoverCell.material.dispose()
      hoverCell.parent?.remove(hoverCell)
      hoverCell = null
    }
  }

  watch(opts.sceneRefs, (v) => {
    if (v) setup()
  })
  watch(opts.items, () => rebuild(), { deep: true })
  onBeforeUnmount(teardown)
}
