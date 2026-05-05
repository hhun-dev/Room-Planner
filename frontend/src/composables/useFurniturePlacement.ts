import * as THREE from 'three'
import { onBeforeUnmount, watch, type Ref, type ShallowRef } from 'vue'
import type { FurnitureItem, FurnitureType } from '@/types/room'
import { gridToWorld } from './useGrid'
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
  sceneRefs: ShallowRef<ThreeSceneRefs | null>
  items: Ref<FurnitureItem[]>
}

// Read-only 미리보기. 사용자 입력 이벤트는 바인딩하지 않는다.
// items 가 바뀌면 메시를 재구성하고, OrbitControls 로 회전·줌만 허용.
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

  function teardown(): void {
    if (!furnitureGroup) return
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

  watch(opts.sceneRefs, (v) => {
    if (v) setup()
  })
  watch(opts.items, () => rebuild(), { deep: true })
  onBeforeUnmount(teardown)
}
