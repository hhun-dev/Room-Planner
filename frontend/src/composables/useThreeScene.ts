import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { onBeforeUnmount, onMounted, shallowRef, type Ref, type ShallowRef } from 'vue'
import { DEFAULT_GRID_CONFIG } from './useGrid'

export interface ThreeSceneRefs {
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  renderer: THREE.WebGLRenderer
  controls: OrbitControls
  floor: THREE.Mesh
  grid: THREE.GridHelper
}

export interface ThreeSceneHandle {
  refs: ShallowRef<ThreeSceneRefs | null>
  dispose: () => void
}

export function useThreeScene(container: Ref<HTMLElement | null>): ThreeSceneHandle {
  const refs = shallowRef<ThreeSceneRefs | null>(null)
  let animationId: number | null = null
  let resizeObserver: ResizeObserver | null = null

  function init(el: HTMLElement): void {
    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x0e1116)

    const camera = new THREE.PerspectiveCamera(
      50,
      el.clientWidth / el.clientHeight,
      0.1,
      100,
    )
    camera.position.set(0, 10, 14)
    camera.lookAt(0, 0, 0)

    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setPixelRatio(window.devicePixelRatio)
    renderer.setSize(el.clientWidth, el.clientHeight)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    el.appendChild(renderer.domElement)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.08
    controls.maxPolarAngle = Math.PI / 2.2
    controls.minDistance = 5
    controls.maxDistance = 30

    const ambient = new THREE.AmbientLight(0xffffff, 0.5)
    scene.add(ambient)
    const worldSize = DEFAULT_GRID_CONFIG.size * DEFAULT_GRID_CONFIG.cellSize
    const dir = new THREE.DirectionalLight(0xffffff, 0.9)
    dir.position.set(8, 14, 6)
    dir.castShadow = true
    dir.shadow.mapSize.set(1024, 1024)
    // shadow camera 를 그리드 전체를 덮도록 잡아야 가구가 잘리지 않는다.
    const half = worldSize / 2 + 1
    dir.shadow.camera.left = -half
    dir.shadow.camera.right = half
    dir.shadow.camera.top = half
    dir.shadow.camera.bottom = -half
    dir.shadow.camera.near = 0.5
    dir.shadow.camera.far = 50
    dir.shadow.bias = -0.0005
    scene.add(dir)

    const floorGeom = new THREE.PlaneGeometry(worldSize, worldSize)
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x1e242d, roughness: 0.9 })
    const floor = new THREE.Mesh(floorGeom, floorMat)
    floor.rotation.x = -Math.PI / 2
    floor.receiveShadow = true
    scene.add(floor)

    const grid = new THREE.GridHelper(worldSize, DEFAULT_GRID_CONFIG.size, 0x30363d, 0x30363d)
    grid.position.y = 0.002
    scene.add(grid)

    refs.value = { scene, camera, renderer, controls, floor, grid }

    resizeObserver = new ResizeObserver(onResize)
    resizeObserver.observe(el)
    animate()
  }

  function onResize(): void {
    if (!refs.value || !container.value) return
    const { renderer, camera } = refs.value
    const w = container.value.clientWidth
    const h = container.value.clientHeight
    renderer.setSize(w, h)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }

  function animate(): void {
    if (!refs.value) return
    refs.value.controls.update()
    refs.value.renderer.render(refs.value.scene, refs.value.camera)
    animationId = requestAnimationFrame(animate)
  }

  function dispose(): void {
    if (animationId !== null) {
      cancelAnimationFrame(animationId)
      animationId = null
    }
    resizeObserver?.disconnect()
    resizeObserver = null
    if (!refs.value) return
    const { scene, renderer, controls, floor, grid } = refs.value
    scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose()
        const m = obj.material
        if (Array.isArray(m)) m.forEach((mm) => mm.dispose())
        else m.dispose()
      }
    })
    floor.geometry.dispose()
    if (floor.material instanceof THREE.Material) floor.material.dispose()
    grid.dispose()
    controls.dispose()
    renderer.dispose()
    if (container.value && renderer.domElement.parentElement === container.value) {
      container.value.removeChild(renderer.domElement)
    }
    refs.value = null
  }

  onMounted(() => {
    if (container.value) init(container.value)
  })

  onBeforeUnmount(dispose)

  return { refs, dispose }
}
