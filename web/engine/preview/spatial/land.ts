import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const { sin, cos, PI, hypot, max, min, floor } = Math
export const tau = PI * 2

// Keep rocks, vegetation and clearings consistent across visits and camera views.
function noise(x: number, z: number) {
  function hash(a: number, b: number) {
    const n = sin(134.23 * a + 378.02 * b) * 233.64
    return n - floor(n)
  }
  const a = floor(x),
    b = floor(z)
  const u = x - a,
    v = z - b
  const lerp = THREE.MathUtils.lerp
  return lerp(lerp(hash(a, b), hash(a + 1, b), u), lerp(hash(a, b + 1), hash(a + 1, b + 1), u), v)
}

export function height(x: number, z: number) {
  const slope =
    max(0, x - 2.6) * 0.25 +
    max(0, -x - 2.4) * 0.24 +
    max(0, z - 1) * 0.28 +
    max(0, z - 2.71) * max(0, 1 - Math.abs(x - 2.5) * 0.63) * 0.87
  return (
    2.98 -
    slope +
    (0.19 * noise(x, z) + 0.15 * noise(2 * x, 2 * z) + 0.11 * sin(1.5 * x + z)) *
      min(1, hypot(x * 0.38, z * 0.6))
  )
}

function point(r: number, a: number) {
  const d =
    r * (1 + 0.068 * sin(3 * a + 1) + 0.053 * sin(5 * a + 2) + 0.032 * cos(11 * a) + 0.016 * sin(23 * a))
  const x = cos(a) * 7.25 * d,
    z = sin(a) * 4.98 * d
  return { x, z, y: height(x, z) }
}

function cliff(map: THREE.Texture, normalMap: THREE.Texture) {
  const geometries: THREE.BufferGeometry[] = []
  const material = new THREE.MeshLambertMaterial({ map, normalMap, vertexColors: true })
  material.normalScale.set(1.2, 1.2)
  function add(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    angle: number,
    seed: number,
  ) {
    const geo = new THREE.IcosahedronGeometry(1, w > 0.58 ? 2 : 1)
    const pos = geo.getAttribute('position'),
      uv = geo.getAttribute('uv')
    const colors = [],
      color = new THREE.Color()
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i),
        py = pos.getY(i),
        pz = pos.getZ(i)
      const scale = 0.77 + noise(px * 5 + seed + py * 3, pz * 4 + seed) * 0.45
      const lx = px * w * scale - 0.24 * py * h,
        lz = pz * d * scale
      const ly = py * h * (scale * 0.5 + 0.5) + 0.09 * w * sin(px * 2 + seed)
      pos.setXYZ(i, x + lx * cos(angle) - lz * sin(angle), y + ly, z + lz * cos(angle) + lx * sin(angle))
      const v =
        max(0.17, min(1, 0.4 + (ly + y) * 1.3)) * (1.65 + scale + 0.7 * noise(seed + lx, lz + ly))
      color.setRGB(v * 1.02, v * 1.13, v * 1.24)
      colors.push(color.r, color.g, color.b)
    }
    geo.computeVertexNormals()
    const n = geo.getAttribute('normal')
    // Use the dominant projection per face to avoid stretching the rock relief.
    for (let i = 0; i < pos.count; i++) {
      const a = Math.abs(n.getX(i)),
        b = Math.abs(n.getY(i)),
        c = Math.abs(n.getZ(i))
      uv.setXY(
        i,
        (a > b && a > c ? pos.getZ(i) : pos.getX(i)) * 0.45,
        b > max(a, c) ? pos.getZ(i) * 0.45 : pos.getY(i) * 0.45,
      )
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    geometries.push(geo)
  }
  function build() {
    const stone = new THREE.Mesh(mergeGeometries(geometries), material)
    stone.castShadow = stone.receiveShadow = true
    return stone
  }
  return { add, build }
}

export function makeLand(scene: THREE.Scene, textures: THREE.Texture[]) {
  let seed = 2817
  function random() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const shore = document.createElement('canvas')
  shore.width = shore.height = 512
  const ctx = shore.getContext('2d')!
  ctx.fillStyle = 'black'
  ctx.fillRect(0, 0, 512, 512)
  ctx.translate(256, 256)
  ctx.scale(16, 16)
  ctx.fillStyle = 'white'
  function footprint(x: number, z: number, w: number, d: number, a: number) {
    ctx.beginPath()
    ctx.ellipse(x, z, w, d, a, 0, tau)
    ctx.fill()
  }
  footprint(0, 0, 6.75, 4.5, 0)
  const cliffside = cliff(textures[0]!, textures[1]!)
  for (let i = 0; i < 90; i++) {
    const a = (tau * i) / 90
    const { x, y, z } = point(0.96 + random() * 0.07, a)
    if (Math.abs(x - 2.48) < 0.97 && z > 0) continue
    const w = 0.36 + random() * 0.73
    const d = 0.47 + random() * 0.5
    const h = y * 0.68 + 0.19 * random()
    cliffside.add(x, y - h + 0.13 + random() * 0.27, z, w, h, d, a, i)
    footprint(x, z, w * 0.89, d * 0.89, a)
  }
  for (let i = 0; i < 210; i++) {
    const a = tau * random()
    const { x, z } = point(0.97 + random() * 0.24, a)
    if (x > 1.21 && x < 4.55 && z > 0) continue
    const w = 0.12 + random() ** 2 * 0.81
    const d = w * (random() + 0.48)
    cliffside.add(x, 0, z, w, w * (0.56 + random()), d, a, i)
    footprint(x, z, w * 0.81, d * 0.81, a)
  }
  for (let j = 0; j < 6; j++) {
    const { x, z } = point(1.35 + random() * 0.43, j * 0.91 + 0.36)
    for (let i = 0; i < 12; i++) {
      const cx = x + random() * 2 - 1,
        cz = z + random() * 1.4 - 0.7
      if (cx > 1.06 && cx < 4.76 && cz > 0) continue
      const w = 0.13 + random() ** 3 * 0.81
      cliffside.add(cx, -0.07, cz, w, w * 1.12, w * 0.8, j, i)
      footprint(cx, cz, w * 0.84, w * 0.67, j)
    }
  }
  scene.add(cliffside.build())
  const positions: number[] = [],
    colors: number[] = [],
    indices: number[] = []
  const color = new THREE.Color(),
    dry = new THREE.Color(0xbeb65e)
  function meadow(x: number, z: number) {
    const path = Math.abs(x - 2.45 + 0.62 * max(0, 2.6 - z))
    const garden = Math.abs(z - 1.24 + 0.11 * sin(x * 3))
    const trail = (path < 0.38 && z > 1) || (garden < 0.33 && x > -1.9 && x < 1.75)
    const v = noise(x * 2, z * 2) * 0.6 + noise(x, z) * 0.74
    if (trail) color.setHex(0xc6a16c)
    else color.setHex(0x4a5c28).lerp(dry, v * 0.79)
    color.multiplyScalar(0.72 + random() * 0.4)
    return trail
  }
  const segments = 158
  for (let j = 0; j <= 43; j++) {
    for (let i = 0; i < segments; i++) {
      const a = (tau * i) / segments
      const { x, y, z } = point(j === 43 ? 0.83 : min(0.965, j / 43), a)
      positions.push(x, j === 43 ? -0.45 : y, z)
      meadow(x, z)
      if (j >= 42) color.setHex(0x68513c)
      colors.push(color.r, color.g, color.b)
      if (j > 0) {
        const n = j * segments + i,
          m = j * segments + ((i + 1) % segments)
        indices.push(n - segments, m - segments, n, n, m - segments, m)
      }
    }
  }

  // Wind-swept clumps. Preserve the track leading from the pier to the tower.
  for (let i = 0; i < 9400; i++) {
    const { x, y, z } = point(0.99 * Math.sqrt(random()), random() * tau)
    if (meadow(x, z) || (Math.abs(x) < 2.9 && Math.abs(z) < 1.04)) continue
    const h = 0.05 + random() * 0.2
    const start = positions.length / 3
    const flower = random() < 0.14
    for (let j = 0; j < 3; j++) {
      const offset = random() * 0.09
      const p = start + j * 3
      positions.push(
        x + offset - 0.04,
        y - 0.06,
        z,
        x + offset + 0.04,
        y - 0.06,
        z + 0.04,
        x + offset + 0.12 * random(),
        y + h * random() + 0.04,
        z + random() * 0.08,
      )
      colors.push(color.r * 0.46, color.g * 0.46, color.b * 0.46, color.r, color.g, color.b)
      colors.push(...(flower ? [1, 0.66, 0.16] : [color.r * 1.72, color.g * 1.48, color.b * 1.23]))
      indices.push(p, p + 1, p + 2)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const grass = new THREE.Mesh(
    geometry,
    new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }),
  )
  grass.receiveShadow = true
  scene.add(grass)

  // Three radii of the island silhouette provide depth cues for the shoal and foam.
  const result = document.createElement('canvas')
  result.width = result.height = 512
  const blur = result.getContext('2d', { willReadFrequently: true })!
  const pixels = blur.createImageData(512, 512)
  for (const [offset, radius] of [
    [0, 6],
    [1, 36],
    [2, 1.8],
  ] as const) {
    blur.filter = 'blur(' + radius + 'px)'
    blur.drawImage(shore, 0, 0)
    const data = blur.getImageData(0, 0, 512, 512).data
    for (let i = 0; i < data.length; i += 4) {
      pixels.data[i + offset] = data[i]!
      pixels.data[i + 3] = 255
    }
  }
  blur.putImageData(pixels, 0, 0)
  const map = new THREE.CanvasTexture(result)
  map.flipY = false
  return { map, random }
}
