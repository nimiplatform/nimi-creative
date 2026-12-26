import {
  AmbientLight,
  type BufferGeometry,
  type Material,
  DirectionalLight,
  HemisphereLight,
  MeshBasicMaterial,
  OrthographicCamera,
  Scene,
  SkinnedMesh,
  Vector3,
  WebGLRenderer,
} from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const headURL = '/lab/face/portrait.glb.gz'

export type Expression = { smile: number; blink: number; jaw: number; gaze: number }
export type Capture = {
  weights: number[]
  headRotVec: number[]
  leftEyeRotVec: number[]
  rightEyeRotVec: number[]
  pts: number
}

export async function openViewer(canvas: HTMLCanvasElement, tracking: boolean, signal: AbortSignal) {
  const response = await fetch(headURL, { signal })
  if (!response.ok) throw new Error(response.statusText)
  const glb = await new Response(response.body!.pipeThrough(new DecompressionStream('gzip')), {
    headers: { 'Content-Type': 'model/gltf-binary' },
  }).blob()
  const { scene: head } = await new GLTFLoader().parseAsync(await glb.arrayBuffer(), '')
  signal.throwIfAborted()

  const meshes: SkinnedMesh<BufferGeometry, Material>[] = []
  head.traverse((object) => {
    if (object instanceof SkinnedMesh) meshes.push(object)
  })
  const skin = meshes.find((mesh) => mesh.material.name === 'skin')!
  const indices = skin.morphTargetDictionary!
  const download = tracking ? undefined : URL.createObjectURL(glb)
  if (download) signal.addEventListener('abort', () => URL.revokeObjectURL(download))

  const context = canvas.getContext('webgl2', { alpha: true, antialias: true })
  if (!context) return { indices, download }

  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  const scene = new Scene()
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 3)
  camera.position.set(tracking ? 0 : 0.32, 0.24, 1)
  const controls = new OrbitControls(camera, canvas)
  controls.target.set(0, 0.163, 0.04)
  controls.minPolarAngle = Math.PI / 3
  controls.maxPolarAngle = (2 * Math.PI) / 3
  controls.rotateSpeed = 0.58
  controls.enablePan = false
  controls.minZoom = 0.8
  controls.maxZoom = 2.3
  controls.update()
  controls.saveState()

  const key = new DirectionalLight(0xfff6e9, 2.12)
  key.position.set(-0.74, 0.75, 0.85)
  const rim = new DirectionalLight(0xb9edff, 3.4)
  rim.position.set(0.85, 0.68, -0.9)
  camera.add(key, key.target, rim, rim.target)
  scene.add(head, camera, new AmbientLight(0x91b9d8, 0.43), new HemisphereLight(0xe2f1ff, 0xc0b9bd, 1.2))

  const wire = skin.clone()
  wire.material = new MeshBasicMaterial({
    wireframe: true,
    color: 0x004b53,
    transparent: true,
    opacity: 0.23,
    depthWrite: false,
  })
  for (const mesh of [...meshes, wire]) mesh.morphTargetInfluences = skin.morphTargetInfluences
  skin.material.polygonOffsetFactor = 1
  skin.material.polygonOffsetUnits = 1
  skin.parent!.add(wire)

  const render = () => renderer.render(scene, camera)
  controls.addEventListener('change', render)
  const resize = new ResizeObserver(() => {
    const { clientWidth: width, clientHeight: height } = canvas
    if (!width || !height) return
    const h = Math.max(0.271, (0.196 * height) / width)
    camera.top = h / 2
    camera.bottom = -camera.top
    camera.right = (camera.top * width) / height
    camera.left = -camera.right
    camera.updateProjectionMatrix()
    renderer.setSize(width, height, false)
    render()
  })
  resize.observe(canvas)

  const skull = head.getObjectByName('head')!
  const left = head.getObjectByName('left_eye')!
  const right = head.getObjectByName('right_eye')!
  const axis = new Vector3()
  const applyRotation = (joint: typeof skull, rotation: number[]) => {
    axis.fromArray(rotation)
    const angle = axis.length()
    joint.quaternion.setFromAxisAngle(axis.normalize(), angle)
  }
  function pose(frame: Capture | Expression, showMesh: boolean) {
    const weights = skin.morphTargetInfluences!
    if ('weights' in frame) {
      applyRotation(skull, frame.headRotVec)
      applyRotation(left, frame.leftEyeRotVec)
      applyRotation(right, frame.rightEyeRotVec)
      weights.splice(0, weights.length, ...frame.weights)
    } else {
      weights.fill(0)
      weights[indices.jaw_drop!] = frame.jaw / 100
      left.rotation.y = right.rotation.y = (frame.gaze * Math.PI) / 180
      // OpenXR eye-look channels move the lids. The eye joints rotate independently.
      const direction = frame.gaze >= 0 ? 'left' : 'right'
      const angle = Math.abs(frame.gaze) * Math.min(1, (100 - frame.blink) / 50)
      for (const side of ['l', 'r']) {
        weights[indices['lip_corner_puller_' + side]!] = (frame.smile / 100) * 0.88
        weights[indices['cheek_raiser_' + side]!] = (frame.smile / 100) * 0.42
        weights[indices['eyes_closed_' + side]!] = frame.blink / 100
        weights[indices['eyes_look_' + direction + '_' + side]!] =
          angle / (direction[0] === side ? 35 : 30)
      }
    }

    skin.material.polygonOffset = wire.visible = showMesh
    render()
  }

  signal.addEventListener('abort', () => {
    resize.disconnect()
    controls.dispose()
    wire.material.dispose()
    for (const mesh of meshes) {
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
    skin.skeleton.dispose()
    renderer.dispose()
  })

  return { pose, controls, indices, download }
}
