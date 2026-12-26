import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { makeLand } from './land'
import { makeCoast } from './coast'
import { village } from './village'

const angles = [
  { focus: [0, 3.98, 0.35], azimuth: 0.72, elevation: 0.137, distance: 27.4 },
  { focus: [-1.26, 6.1, 0.12], azimuth: -0.59, elevation: 0.083, distance: 16.85 },
  { focus: [0, 1, 1.35], azimuth: 1.68, elevation: 1.23, distance: 33.64 },
] as const

export function createIsland(canvas: HTMLCanvasElement, onMove: () => void) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.type = THREE.PCFShadowMap
  const scene = new THREE.Scene()
  scene.fog = new THREE.FogExp2(0xffebd1, 0.008)
  const camera = new THREE.PerspectiveCamera(33, 1, 0.16, 540)
  const orbit = new OrbitControls(camera, canvas)
  orbit.enablePan = false
  orbit.minDistance = 10
  orbit.maxDistance = 52
  orbit.minPolarAngle = 0.02
  orbit.maxPolarAngle = Math.PI / 2 + 0.025
  orbit.zoomSpeed = 0.85
  const light = new THREE.DirectionalLight(0xffe2b6, 3.35)
  light.position.set(-16, 12, 9)
  light.castShadow = true
  light.shadow.mapSize.set(1536, 1536)
  Object.assign(light.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 0.25, far: 48 })
  light.shadow.normalBias = 0.026
  light.shadow.bias = -0.00025
  const fill = new THREE.HemisphereLight(0xe0ebff, 0x779d9b, 1.38)
  scene.add(light, fill)

  let dirty = true
  const loader = new THREE.TextureLoader()
  const textures = ['diff', 'nor_gl'].map((name) => {
    const texture = loader.load('/lab/spatial/rock-' + name + '.jpg', () => {
      dirty = true
    })
    if (name === 'diff') texture.colorSpace = THREE.SRGBColorSpace
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping
    texture.anisotropy = 4
    return texture
  })
  const { map, random } = makeLand(scene, textures)
  const beacon = village(scene, random)
  const coast = makeCoast(scene, map)
  renderer.shadowMap.needsUpdate = true

  function twilight(dark: boolean) {
    beacon.night.value = coast.night.value = dark ? 1 : 0
    beacon.windows.color.setHex(dark ? 0xfff1a7 : 0x283846)
    beacon.beam.visible = dark
    fill.color.setHex(dark ? 0x7fafff : 0xe0ebff)
    fill.intensity = dark ? 0.52 : 1.38
    light.color.setHex(dark ? 0x90baff : 0xffe2b6)
    light.intensity = dark ? 0.88 : 3.35
    scene.fog!.color.setHex(dark ? 0x223a5c : 0xffebd1)
    dirty = true
  }
  let preset: number | null = 0
  function view(i: number) {
    preset = i
    const shot = angles[i]!
    const { azimuth, elevation, focus } = shot
    orbit.target.fromArray(focus)
    const distance = shot.distance * Math.max(1, (i === 1 ? 0.85 : 1.24) / camera.aspect)
    camera.position.setFromSphericalCoords(distance, Math.PI / 2 - elevation, azimuth).add(orbit.target)
    orbit.update()
    dirty = true
  }
  function moved() {
    preset = null
    onMove()
  }
  function zoom(scale: number) {
    camera.position.sub(orbit.target).multiplyScalar(scale).add(orbit.target)
    orbit.update()
    moved()
  }
  function key(key: string) {
    if (key === '+' || key === '=') zoom(0.8)
    else if (key === '-') zoom(1.25)
    else if (key.startsWith('Arrow')) {
      const coords = new THREE.Spherical().setFromVector3(camera.position.clone().sub(orbit.target))
      coords.theta += key === 'ArrowLeft' ? 0.105 : key === 'ArrowRight' ? -0.105 : 0
      coords.phi += key === 'ArrowUp' ? -0.085 : key === 'ArrowDown' ? 0.085 : 0
      camera.position.setFromSpherical(coords).add(orbit.target)
      orbit.update()
      moved()
    } else return false
    return true
  }
  orbit.addEventListener('start', moved)
  orbit.addEventListener('change', () => {
    dirty = true
  })
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    if (preset !== null) view(preset)
    dirty = true
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  let frame = 0,
    last = 0,
    visible = true
  const visibility = new IntersectionObserver((entries) => {
    visible = entries[0]!.isIntersecting
  })
  visibility.observe(canvas)
  function animate(now: number) {
    frame = requestAnimationFrame(animate)
    if (!visible || (!dirty && (motion.matches || now - last < 34))) return
    if (!motion.matches) coast.time.value = now * 0.001
    beacon.beam.rotation.y = -0.37 - coast.time.value * 0.54
    if (dirty) coast.reflect(renderer, camera, orbit.target)
    renderer.render(scene, camera)
    last = now
    dirty = false
  }
  animate(0)
  return {
    view,
    zoom,
    key,
    twilight,
    dispose() {
      cancelAnimationFrame(frame)
      observer.disconnect()
      visibility.disconnect()
      orbit.dispose()
      for (const obj of scene.children) {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose()
          obj.material.dispose()
          if (obj instanceof THREE.InstancedMesh) obj.dispose()
        }
      }
      for (const texture of textures) texture.dispose()
      beacon.paint.dispose()
      light.shadow.dispose()
      map.dispose()
      coast.buffer.dispose()
      renderer.dispose()
    },
  }
}
