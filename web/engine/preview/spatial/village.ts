import * as THREE from 'three'
import { height, tau } from './land'

type Shape = 'beam' | 'pole' | 'cap' | 'crown' | 'ring' | 'cone' | 'wall' | 'glass' | 'pane'

export function village(scene: THREE.Scene, random: () => number) {
  const shapes = {
    pane: new THREE.BoxGeometry(),
    beam: new THREE.BoxGeometry(),
    pole: new THREE.CylinderGeometry(1, 1, 1, 24),
    wall: new THREE.CylinderGeometry(0.946, 1, 1, 48),
    cap: new THREE.CylinderGeometry(0.18, 1, 1, 28),
    crown: new THREE.IcosahedronGeometry(1, 1),
    ring: new THREE.TorusGeometry(1, 0.012, 5, 52),
    cone: new THREE.CylinderGeometry(0, 1, 1, 5),
    glass: new THREE.CylinderGeometry(1, 1, 1, 24),
  }
  const parts = new Map<Shape, { matrix: THREE.Matrix4; color: number }[]>()
  const obj = new THREE.Object3D()
  const add = (
    shape: Shape,
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) => {
    obj.position.set(x, y, z)
    obj.scale.set(w, h, d)
    obj.rotation.set(rx, ry, rz, 'YXZ')
    obj.updateMatrix()
    if (!parts.has(shape)) parts.set(shape, [])
    parts.get(shape)!.push({ matrix: obj.matrix.clone(), color })
  }
  const red = 0xc33f25,
    white = 0xf5e9d2,
    metal = 0x27373a,
    slate = 0x374447,
    oak = 0x805032
  const { PI, cos, sin } = Math
  const tower = -1.68
  const pole = (col: number, r: number, h: number, y: number) => add('pole', col, tower, y, 0, r, h, r)
  function railing(y: number, r: number, posts: number) {
    for (let i = 0; i < posts; i++) {
      const a = (i * tau) / posts
      add('pole', metal, tower + r * cos(a), y + 0.19, r * sin(a), 0.014, 0.4, 0.014)
    }
    for (const dy of [0.17, 0.37]) add('ring', metal, tower, y + dy, 0, r, r, r, PI / 2)
  }
  pole(slate, 1.07, 0.45, 3.22)
  pole(white, 0.99, 0.14, 3.47)
  for (let j = 0; j < 8; j++) {
    const radius = 0.963 * 0.946 ** j
    add(
      'wall',
      j === 3 || j === 4 ? red : white,
      tower,
      3.52 + (j + 0.5) * 0.57,
      0,
      radius,
      0.574,
      radius,
    )
    if (j % 2 === 1) {
      for (let i = 0; i < 4; i++) {
        const a = (i * PI) / 2 + (j === 5 || j === 1 ? 0 : PI / 4)
        const x = tower + radius * 0.967 * sin(a),
          z = radius * 0.967 * cos(a)
        const y = 3.52 + (j + 0.5) * 0.57
        add('beam', slate, x, y, z, 0.187, 0.32, 0.063, 0, a)
        add('pane', 0xe8ab65, x + 0.012 * sin(a), y, z + 0.012 * cos(a), 0.119, 0.241, 0.07, 0, a)
        add('beam', slate, x, y, z, 0.171, 0.023, 0.103, 0, a)
        add('beam', 0xf3f0da, x, y - 0.17, z, 0.225, 0.045, 0.106, 0, a)
      }
    }
  }
  add('beam', white, tower, 3.73, 0.925, 0.54, 0.97, 0.12)
  add('beam', 0x793127, tower, 3.7, 0.993, 0.4, 0.85, 0.04)
  for (const x of [-0.12, -0.04, 0.04, 0.12]) add('beam', oak, tower + x, 3.7, 1.016, 0.008, 0.85, 0.01)
  add('beam', metal, tower, 4.21, 1.037, 0.61, 0.06, 0.34)
  pole(white, 0.875, 0.048, 4.66)
  pole(red, 0.84, 0.076, 5.18)
  pole(red, 0.756, 0.068, 6.402)
  for (let i = 0; i < 4; i++)
    add('beam', 0xc4b9a1, tower, 3.22 - i * 0.07, 1.04 + i * 0.11, 0.6, 0.15, 0.13)
  pole(slate, 0.705, 0.13, 8.04)
  pole(white, 0.78, 0.13, 8.14)
  pole(metal, 0.975, 0.11, 8.24)
  railing(8.3, 0.92, 19)
  pole(red, 0.57, 0.31, 8.43)
  pole(metal, 0.618, 0.055, 8.59)
  add('glass', 0xffde88, tower, 8.96, 0, 0.45, 0.7, 0.45)
  for (let i = 0; i < 10; i++) {
    const a = (tau * i) / 10
    add('pole', metal, tower + cos(a) * 0.466, 8.966, sin(a) * 0.466, 0.024, 0.765, 0.024)
  }
  add('ring', metal, tower, 8.95, 0, 0.48, 0.48, 0.48, PI / 2)
  pole(slate, 0.62, 0.12, 9.34)
  add('cap', red, tower, 9.59, 0, 0.66, 0.46, 0.66)
  pole(metal, 0.1, 0.18, 9.86)
  pole(metal, 0.019, 0.58, 10.12)
  add('crown', red, tower, 10.39, 0, 0.059, 0.065, 0.059)
  function keeper(x: number, z: number, w: number, bottom: number) {
    const h = w * 0.445,
      d = w * 0.63
    const eave = bottom + h
    add('beam', white, x, bottom + h * 0.43, z, w, h * 1.16, d)
    add('beam', slate, x, bottom - 0.12, z, w + 0.045, 0.3, d + 0.04)
    for (let j = 0; j < 12; j++) {
      add('beam', white, x, eave + j * 0.026 * w, z, w, 0.026 * w, d * (1 - j / 12))
    }
    for (const sign of [1, -1]) {
      const roofZ = z + sign * d * 0.27
      add('beam', red, x, eave + d * 0.23, roofZ, w + 0.2, 0.09, d * 0.73, sign * 0.74)
      for (let i = 0; i <= 16; i++)
        add(
          'beam',
          0xa73120,
          x + (i / 16 - 0.5) * (w + 0.15),
          eave + d * 0.28,
          roofZ,
          0.018,
          0.025,
          d * 0.729,
          sign * 0.74,
        )
      add('beam', white, x, eave - 0.025, z + sign * d * 0.54, w + 0.18, 0.082, 0.092)
      add('beam', white, x, eave - h * 0.52, z + sign * d * 0.51, w * 0.203, h * 0.844, 0.085)
      add('beam', 0x7e3827, x, eave - h * 0.54, z + sign * d * 0.527, w * 0.157, h * 0.786, 0.073)
      add('beam', slate, x, eave - h * 0.11, z + sign * d * 0.57, w * 0.232, h * 0.061, 0.228)
      add('beam', slate, x, bottom + 0.03, z + sign * d * 0.58, w * 0.203, 0.112, 0.262)
      add('beam', 0xbaa78c, x, bottom - 0.021, z + sign * d * 0.674, w * 0.243, 0.093, 0.144)
      for (const u of [-0.32, 0.32]) {
        const cx = x + u * w,
          y = eave - h * 0.44,
          sz = z + sign * d * 0.51
        add('pane', 0xffc667, cx, y, sz, w * 0.148, h * 0.36, 0.052)
        for (const side of [1, -1]) {
          add('beam', 0x325759, cx + side * w * 0.098, y, sz, w * 0.034, h * 0.388, 0.059)
          add('beam', white, cx + side * w * 0.075, y, sz, w * 0.012, h * 0.395, 0.081)
        }
        add('beam', white, cx, y, sz, w * 0.014, h * 0.36, 0.073)
        add('beam', white, cx, y, sz, w * 0.16, h * 0.032, 0.074)
        add('beam', white, cx, y - h * 0.19, sz, w * 0.2, h * 0.056, 0.096)
      }
      add('beam', metal, x + sign * w * 0.503, eave + h * 0.11, z, 0.045, h * 0.27, d * 0.15)
    }
    add('beam', slate, x, eave + d * 0.488, z, w + 0.23, 0.072, 0.079)
    add('beam', 0xb35f42, x + w * 0.29, eave + d * 0.42, z - d * 0.12, 0.2, d * 0.74, 0.22)
    add('beam', slate, x + w * 0.29, eave + d * 0.78, z - d * 0.12, 0.26, 0.1, 0.28)
  }
  keeper(1.1, -0.06, 2.45, 3.17)
  keeper(0.42, -2.27, 1.75, 3.04)
  // Railings on the headland, stepped approach, timber pier and mooring piles.
  for (const side of [-1, 1]) {
    const x = side * 3.22
    for (let i = 0; i < 12; i++) {
      const z = -2.5 + i * 0.444,
        y = height(x, z)
      add('beam', 0x906b47, x, y + 0.14, z, 0.064, 0.56, 0.07)
      if (i > 0) {
        const delta = y - height(x, z - 0.444)
        for (const dy of [0.14, 0.32])
          add(
            'beam',
            0xc7a171,
            x,
            y + dy - delta / 2,
            z - 0.222,
            0.045,
            0.042,
            Math.hypot(delta, 0.444),
            -Math.atan(delta / 0.444),
          )
      }
    }
    for (let i = 0; i < 8; i++) {
      const z = 3.12 + i * 0.77
      const y = i < 4 ? 2.65 - i * 0.55 : 0.92
      add('pole', oak, 2.46 + side * 0.52, y / 2 - 0.18, z, 0.065, y + 0.44, 0.065)
      add('pole', 0xdbc194, 2.46 + side * 0.52, y - 0.032, z, 0.069, 0.054, 0.069)
    }
  }
  for (let j = 0; j < 33; j++) {
    const z = 2.96 + j * 0.174,
      y = Math.max(0.68, 2.7 - j * 0.135)
    add('beam', j % 3 === 1 ? 0xab7242 : 0xc28d55, 2.46, y, z, 1 + random() * 0.04, 0.12, 0.16)
  }
  for (const s of [-1, 1]) {
    add('beam', oak, 2.46 + s * 0.32, 1.5, 4.23, 0.095, 0.186, 3.38, 0.662)
    add('beam', oak, 2.46 + s * 0.32, 0.55, 7.14, 0.096, 0.16, 3.11)
  }
  // A small moored clinker dinghy.
  for (let i = 0; i < 14; i++) {
    const t = i / 13
    const w = 0.66 * Math.sqrt(1 - t * t)
    add('beam', 0x274956, 3.51, 0.098, 6.56 + t * 1.82, w, 0.25, 0.15)
    add('beam', white, 3.51, 0.202, 6.56 + t * 1.82, w + 0.028, 0.064, 0.15)
    add('beam', i % 5 === 1 ? 0xe1b680 : oak, 3.51, 0.235, 6.56 + t * 1.82, w * 0.81, 0.03, 0.15)
  }
  for (let j = 0; j < 68; j++) {
    const x = (random() - 0.5) * 11.7,
      z = (random() - 0.5) * 6.1
    if (Math.abs(x) < 3.37 || (x * x) / 36 + (z * z) / 15 > 0.98) continue
    const y = height(x, z)
    const h = (0.42 + random() ** 2 * 2.1) * (z > 1 ? 0.5 : 1)
    add('beam', oak, x, y + 0.27 * h, z, 0.084, h * 0.68, 0.09)
    for (let i = 0; i < 8; i++) {
      const r = h * (0.209 - i * 0.025)
      const tone = [0x2c5037, 0x355931, 0x254635, 0x485f2b][j % 4]!
      add('cone', tone, x + 0.17 * i * r, y + h * (0.39 + i * 0.098), z, r, 0.45 * h, r, 0, i * 2, -0.09)
      for (let k = 0; k < 5; k++) {
        const a = (tau * k) / 5 + i + random()
        add(
          'cone',
          tone,
          x + 0.17 * i * r + 0.66 * r * cos(a),
          y + h * (0.39 + i * 0.09),
          z + 0.66 * r * sin(a),
          r * 0.48,
          r * (1 + random()),
          r * 0.52,
          -0.51 * sin(a),
          0,
          0.51 * cos(a),
        )
      }
    }
  }
  for (let j = 0; j < 86; j++) {
    const a = random() * tau
    const x = (4.4 + random() * 1.66) * cos(a),
      z = (3.2 + random() * 0.96) * sin(a)
    if (z > 0 && Math.abs(x - 2.46) < 1.2) continue
    for (let i = 0; i < 4; i++) {
      const r = 0.1 + 0.21 * random()
      add(
        'crown',
        j % 3 === 0 ? 0x959130 : 0x4b7031,
        x + random() * 0.5,
        height(x, z) + 0.06,
        z + random() * 0.43,
        r,
        r * random() + 0.08,
        r,
      )
    }
  }

  // Weathered limewash and painted timber.
  const grain = new Uint8Array(256 * 128 * 4)
  for (let j = 0; j < 128; j++) {
    for (let i = 0; i < 256; i++) {
      const index = (256 * j + i) * 4
      const tone = 241 + random() * 14 - ((j + 1) % 19 === 0 ? 13 : 0) - random() ** 13 * 42
      grain.fill(tone, index, index + 3)
      grain[index + 3] = 255
    }
  }
  const paint = new THREE.DataTexture(grain, 256, 128)
  paint.wrapS = paint.wrapT = THREE.RepeatWrapping
  paint.generateMipmaps = true
  paint.minFilter = THREE.LinearMipmapLinearFilter
  paint.magFilter = THREE.LinearFilter
  paint.needsUpdate = true
  const plaster = new THREE.MeshLambertMaterial({ map: paint })
  const surface = new THREE.MeshLambertMaterial()
  const windows = new THREE.MeshBasicMaterial({ color: 0x283846 })
  const lantern = new THREE.MeshBasicMaterial()
  for (const [shape, instances] of parts) {
    const material =
      shape === 'glass'
        ? lantern
        : shape === 'pane'
          ? windows
          : shape === 'beam' || shape === 'wall'
            ? plaster
            : surface
    const mesh = new THREE.InstancedMesh(shapes[shape], material, instances.length)
    instances.forEach(({ matrix, color }, i) => {
      mesh.setMatrixAt(i, matrix)
      mesh.setColorAt(i, new THREE.Color(color))
    })
    mesh.receiveShadow = mesh.castShadow = shape !== 'glass'
    scene.add(mesh)
  }
  const night = { value: 0 }
  const halo = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 3.8),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
      uniforms: { night },
      vertexShader: `
      varying vec2 vUv;
      void main(){
        vUv=uv;
        vec4 center=modelViewMatrix*vec4(0.,0.,0.,1.);
        gl_Position=projectionMatrix*(center+vec4(position.xy,0.,0.));
      }`,
      fragmentShader: `
      uniform float night;
      varying vec2 vUv;
      void main(){
        float r=length(vUv-.5);
        float glow=pow(max(0.,1.-r*2.),3.);
        gl_FragColor=vec4(1.,.58,.17,glow*(.6+night*.68));
      }`,
    }),
  )
  halo.position.set(tower, 8.96, 0)
  halo.frustumCulled = false
  // Pivot around the lantern so both the sweep and its reflection follow the lens.
  const shaft = new THREE.CylinderGeometry(0.17, 1.16, 13, 24, 1, true)
  shaft.translate(0, -6.51, 0).rotateZ(PI / 2)
  const beam = new THREE.Mesh(
    shaft,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
      varying float strength;
      void main(){
        vec3 n=normalMatrix*normal;
        vec4 p=modelViewMatrix*vec4(position,1.);
        strength=uv.y*uv.y*abs(dot(n,normalize(p.xyz)));
        gl_Position=projectionMatrix*p;
      }`,
      fragmentShader: `
      varying float strength;
      void main(){gl_FragColor=vec4(1.,.74,.38,.63*strength);}
    `,
    }),
  )
  beam.position.copy(halo.position)
  beam.visible = false
  scene.add(halo, beam)
  return { paint, beam, night, windows }
}
