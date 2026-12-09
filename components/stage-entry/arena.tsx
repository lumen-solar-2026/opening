'use client'

import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { MeshReflectorMaterial } from '@react-three/drei'
import * as THREE from 'three'
import { trussGeometry } from './backstage'
import { createLedTexture } from './led-texture'
import { PALETTE, STAGE_FRONT, STAGE_Y, STAIR_END, seeded, type Quality, type Rig } from './rig'

const CENTER = new THREE.Vector3(0, 0, STAGE_FRONT)
const ARC = 1.72
const FOG = new THREE.Color('#0b0812')

/* ------------------------------------------------------------------ */
/* Crowd layout                                                        */
/* ------------------------------------------------------------------ */

type Seat = { x: number; y: number; z: number; floor: boolean }

const LOWER_ROWS = Array.from({ length: 18 }, (_, i) => ({ r: 37 + i * 1.3, y: 1.4 + i * 0.62 }))
const UPPER_ROWS = Array.from({ length: 14 }, (_, i) => ({ r: 64 + i * 1.25, y: 16.5 + i * 0.72 }))

/** Irregular, clumped crowd: noise-driven gaps, vomitory aisles, jittered rows. Never a perfect grid. */
function layoutCrowd(quality: Quality) {
  const rand = seeded(7)
  const density = quality === 'high' ? 1 : 1.6
  const seats: Seat[] = []
  const clump = (x: number, z: number) =>
    0.5 + 0.5 * Math.sin(x * 0.21 + Math.sin(z * 0.13) * 2) * Math.cos(z * 0.17 + x * 0.05)

  const step = 0.8 * density
  for (let z = STAGE_FRONT - 3.4; z > -83; z -= step) {
    const half = 13 + (STAGE_FRONT - z) * 0.45
    for (let x = -half; x < half; x += step) {
      if (Math.abs(x) < 1.2 && z > STAGE_FRONT - 6) continue
      if (rand() > 0.5 + 0.5 * clump(x, z)) continue
      seats.push({
        x: x + (rand() - 0.5) * step * 0.9,
        y: 0,
        z: z + (rand() - 0.5) * step * 0.9,
        floor: true,
      })
    }
  }

  const spacing = 0.72 * density
  for (const { r, y } of [...LOWER_ROWS, ...UPPER_ROWS]) {
    const count = Math.floor((ARC * 2 * r) / spacing)
    const rowShift = rand() * 0.5
    for (let k = 0; k < count; k++) {
      const a = -ARC + ((k + rowShift + (rand() - 0.5) * 0.6) / count) * ARC * 2
      const aisle = Math.abs(((a + ARC) % 0.52) - 0.26) < 0.025
      if (aisle || rand() < 0.1 + 0.15 * (1 - clump(a * 20, r))) continue
      const rr = r + (rand() - 0.5) * 0.35
      seats.push({ x: Math.sin(a) * rr, y, z: CENTER.z - Math.cos(a) * rr, floor: false })
    }
  }
  return seats
}

/* ------------------------------------------------------------------ */
/* Lightsticks: oriented glow rods, pixel-clamped so distant ones stay visible */
/* ------------------------------------------------------------------ */

const stickVertex = /* glsl */ `
  uniform float uTime;
  uniform float uMotion;
  uniform float uFocal;
  uniform float uLight;
  attribute vec3 aPos;
  attribute vec3 aColor;
  attribute vec4 aSeed;
  varying vec2 vUv;
  varying vec3 vColor;
  varying float vGlow;
  void main() {
    float t = uTime * aSeed.y + aSeed.x * 6.2831;
    float travel = 0.5 + 0.5 * sin(uTime * 1.25 - length(aPos.xz - vec2(0.0, ${STAGE_FRONT.toFixed(1)})) * 0.11 + aSeed.x * 1.4);
    float tilt = (aSeed.w - 0.5) * 0.4 + sin(t) * aSeed.z * uMotion * (0.55 + travel * 0.9);
    vec3 p = aPos;
    p.x += sin(t * 0.7) * 0.2 * uMotion;
    p.y += abs(sin(t * 0.5)) * 0.14 * uMotion;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    float depth = max(-mv.z, 0.5);
    float pxWorld = depth / uFocal;
    float len = max(0.5 + aSeed.w * 0.22, 5.0 * pxWorld);
    float wid = max(0.2, 3.0 * pxWorld);
    vec2 local = vec2(position.x * wid, (position.y + 0.5) * len);
    float c = cos(tilt);
    float s = sin(tilt);
    mv.xy += vec2(local.x * c - local.y * s, local.x * s + local.y * c);
    float beat = 0.8 + 0.2 * sin(uTime * 3.1 + aSeed.x * 21.0);
    float fade = 0.5 + 0.5 * exp(-depth * 0.012);
    vGlow = (0.55 + 0.6 * travel) * beat * fade * (0.4 + uLight * 0.6);
    vColor = aColor;
    vUv = position.xy + 0.5;
    gl_Position = projectionMatrix * mv;
  }
`

const stickFragment = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vColor;
  varying float vGlow;
  void main() {
    float x = abs(vUv.x - 0.5) * 2.0;
    float y = vUv.y;
    float ends = smoothstep(0.0, 0.1, y) * smoothstep(1.0, 0.82, y);
    float core = smoothstep(0.34, 0.0, x) * ends;
    float halo = pow(max(1.0 - x, 0.0), 2.2) * 0.45 * smoothstep(0.0, 0.25, y) * smoothstep(1.0, 0.6, y);
    float tip = smoothstep(0.78, 0.9, y) * smoothstep(0.0, 0.5, 1.0 - x) * 0.6;
    float a = (core * 1.15 + halo + tip) * vGlow;
    gl_FragColor = vec4(vColor * (0.85 + core * 0.7), a);
    #include <colorspace_fragment>
  }
`

const STICK_PURPLE = ['#a98be8', '#8b5cf6', '#c4b0ff', '#7a56e0']
const STICK_GOLD = ['#e3b24f', '#ffb23d', '#f6d27a', '#ff9d2e']
const STICK_WHITE = ['#fff1cf', '#ffffff']

function buildSticks(seats: Seat[]) {
  const rand = seeded(99)
  const pick = (list: string[]) => new THREE.Color(list[Math.floor(rand() * list.length)]).multiplyScalar(1.35)
  const pos: number[] = []
  const color: number[] = []
  const seed: number[] = []
  for (const s of seats) {
    if (rand() > 0.82) continue
    const copies = rand() < 0.12 ? 2 : 1
    for (let c = 0; c < copies; c++) {
      pos.push(s.x + (rand() - 0.5) * 0.5, s.y + 1.65 + rand() * 0.85, s.z + (rand() - 0.5) * 0.3)
      // Left of the aisle leans lumen, right leans solar, with noisy overlap in the middle.
      const purpleChance = THREE.MathUtils.clamp(0.5 - s.x / 70 + (rand() - 0.5) * 0.35, 0.12, 0.88)
      const roll = rand()
      const col = roll < 0.05 ? pick(STICK_WHITE) : roll < 0.05 + 0.95 * purpleChance ? pick(STICK_PURPLE) : pick(STICK_GOLD)
      color.push(col.r, col.g, col.b)
      seed.push(rand(), 1.3 + rand() * 2.3, 0.14 + rand() * 0.55, rand())
    }
  }
  const base = new THREE.PlaneGeometry(1, 1)
  const geo = new THREE.InstancedBufferGeometry()
  geo.setIndex(base.getIndex())
  geo.setAttribute('position', base.getAttribute('position'))
  geo.setAttribute('uv', base.getAttribute('uv'))
  geo.setAttribute('aPos', new THREE.InstancedBufferAttribute(new Float32Array(pos), 3))
  geo.setAttribute('aColor', new THREE.InstancedBufferAttribute(new Float32Array(color), 3))
  geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(seed), 4))
  geo.instanceCount = pos.length / 3
  return geo
}

/* ------------------------------------------------------------------ */
/* Near-crowd silhouettes: flat dark cut-outs with a top rim light     */
/* ------------------------------------------------------------------ */

function createSilhouetteAtlas() {
  const cw = 256
  const ch = 384
  const canvas = document.createElement('canvas')
  canvas.width = cw * 4
  canvas.height = ch
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.fillStyle = '#000'
  ctx.strokeStyle = '#000'
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const cx = 128
  for (let v = 0; v < 4; v++) {
    ctx.save()
    ctx.translate(v * cw, 0)
    ctx.beginPath()
    ctx.moveTo(cx - 76, ch + 20)
    ctx.lineTo(cx - 76, 262)
    ctx.quadraticCurveTo(cx - 76, 198, cx, 198)
    ctx.quadraticCurveTo(cx + 76, 198, cx + 76, 262)
    ctx.lineTo(cx + 76, ch + 20)
    ctx.closePath()
    ctx.fill()
    ctx.fillRect(cx - 15, 160, 30, 52)
    ctx.beginPath()
    ctx.ellipse(cx, 132, 30, 38, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.lineWidth = 26
    if (v === 1) {
      ctx.beginPath()
      ctx.moveTo(cx + 58, 240)
      ctx.lineTo(cx + 98, 66)
      ctx.stroke()
    } else if (v === 2) {
      ctx.beginPath()
      ctx.moveTo(cx - 58, 240)
      ctx.lineTo(cx - 94, 60)
      ctx.moveTo(cx + 58, 240)
      ctx.lineTo(cx + 92, 52)
      ctx.stroke()
    } else if (v === 3) {
      ctx.beginPath()
      ctx.moveTo(cx + 58, 240)
      ctx.lineTo(cx + 106, 156)
      ctx.lineTo(cx + 84, 88)
      ctx.stroke()
      ctx.fillRect(cx + 66, 44, 34, 56)
    }
    ctx.restore()
  }
  // The red channel carries the rim-light amount: strongest at heads and raised arms.
  ctx.globalCompositeOperation = 'source-atop'
  const g = ctx.createLinearGradient(0, 0, 0, ch)
  g.addColorStop(0, 'rgba(255,0,0,1)')
  g.addColorStop(0.45, 'rgba(255,0,0,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, canvas.width, ch)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.NoColorSpace
  tex.anisotropy = 4
  return tex
}

const silhouetteVertex = /* glsl */ `
  uniform float uTime;
  uniform float uMotion;
  attribute float aVar;
  attribute float aTint;
  attribute float aPhase;
  varying vec2 vUv;
  varying float vTint;
  varying float vDepth;
  void main() {
    vec3 p = position;
    p.x += sin(uTime * (1.2 + aPhase) + aPhase * 20.0) * 0.05 * uMotion * p.y;
    vec4 world = modelMatrix * instanceMatrix * vec4(p, 1.0);
    world.y += max(0.0, sin(uTime * 2.4 + aPhase * 30.0)) * 0.07 * uMotion * aTint;
    vec4 mv = viewMatrix * world;
    vUv = vec2((uv.x + aVar) / 4.0, uv.y);
    vTint = aTint;
    vDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`

const silhouetteFragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec3 uLumen;
  uniform vec3 uSolar;
  uniform vec3 uFog;
  uniform float uLight;
  varying vec2 vUv;
  varying float vTint;
  varying float vDepth;
  void main() {
    vec4 t = texture2D(uMap, vUv);
    if (t.a < 0.4) discard;
    vec3 rim = mix(uLumen, uSolar, vTint) * t.r;
    vec3 col = vec3(0.008, 0.007, 0.012) + rim * (0.035 + uLight * 0.18);
    float f = 1.0 - exp(-pow(0.0105 * vDepth, 2.0));
    gl_FragColor = vec4(mix(col, uFog, f), 1.0);
    #include <colorspace_fragment>
  }
`

function Crowd({ rig, quality }: { rig: Rig; quality: Quality }) {
  const gl = useThree((s) => s.gl)
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const silRef = useRef<THREE.InstancedMesh>(null)

  const data = useMemo(() => {
    const seats = layoutCrowd(quality)
    const stickGeo = buildSticks(seats)
    const stickMat = new THREE.ShaderMaterial({
      vertexShader: stickVertex,
      fragmentShader: stickFragment,
      uniforms: { uTime: { value: 0 }, uMotion: { value: 1 }, uFocal: { value: 600 }, uLight: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    })

    const rand = seeded(31)
    const limit = quality === 'high' ? 280 : 150
    const near = seats.filter((s) => s.floor && s.z > -66 && Math.abs(s.x) < 24 && rand() < 0.5).slice(0, limit)
    const silGeo = new THREE.PlaneGeometry(1, 1)
    silGeo.translate(0, 0.5, 0)
    const aVar = new Float32Array(near.length)
    const aTint = new Float32Array(near.length)
    const aPhase = new Float32Array(near.length)
    near.forEach((s, i) => {
      aVar[i] = Math.floor(rand() * 4)
      aTint[i] = s.x < 0 ? (rand() < 0.75 ? 0 : 1) : rand() < 0.75 ? 1 : 0
      aPhase[i] = rand()
    })
    silGeo.setAttribute('aVar', new THREE.InstancedBufferAttribute(aVar, 1))
    silGeo.setAttribute('aTint', new THREE.InstancedBufferAttribute(aTint, 1))
    silGeo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(aPhase, 1))
    const atlas = createSilhouetteAtlas()
    const silMat = new THREE.ShaderMaterial({
      vertexShader: silhouetteVertex,
      fragmentShader: silhouetteFragment,
      uniforms: {
        uMap: { value: atlas },
        uTime: { value: 0 },
        uMotion: { value: 1 },
        uLight: { value: 0 },
        uLumen: { value: new THREE.Color(PALETTE.lumen) },
        uSolar: { value: new THREE.Color(PALETTE.solar) },
        uFog: { value: FOG },
      },
      side: THREE.DoubleSide,
    })
    return { near, stickGeo, stickMat, silGeo, silMat, atlas }
  }, [quality])

  useEffect(() => {
    const mesh = silRef.current
    if (!mesh) return
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const s = new THREE.Vector3()
    const v = new THREE.Vector3()
    const up = new THREE.Vector3(0, 1, 0)
    const rand = seeded(5)
    data.near.forEach((p, i) => {
      const k = 0.88 + rand() * 0.3
      q.setFromAxisAngle(up, (rand() - 0.5) * 0.3)
      s.set(1.12 * k, 1.7 * k, 1)
      m.compose(v.set(p.x, p.y, p.z), q, s)
      mesh.setMatrixAt(i, m)
    })
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [data])

  useEffect(
    () => () => {
      data.stickGeo.dispose()
      data.stickMat.dispose()
      data.silGeo.dispose()
      data.silMat.dispose()
      data.atlas?.dispose()
    },
    [data],
  )

  useFrame(() => {
    const motion = rig.reducedMotion ? 0.25 : 1
    const sm = data.stickMat.uniforms
    sm.uTime.value = rig.clock
    sm.uMotion.value = motion
    sm.uLight.value = rig.light
    sm.uFocal.value = gl.domElement.height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2))
    const am = data.silMat.uniforms
    am.uTime.value = rig.clock
    am.uMotion.value = motion
    am.uLight.value = rig.light
  })

  return (
    <>
      <mesh geometry={data.stickGeo} material={data.stickMat} frustumCulled={false} renderOrder={3} />
      <instancedMesh
        ref={silRef}
        args={[data.silGeo, data.silMat, data.near.length]}
        frustumCulled={false}
      />
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Tiers and shell                                                     */
/* ------------------------------------------------------------------ */

function tierGeometry() {
  const positions: number[] = []
  const segs = 64
  const quad = (a: number[], b: number[], c: number[], d: number[]) => positions.push(...a, ...b, ...c, ...a, ...c, ...d)
  const at = (angle: number, r: number, y: number) => [Math.sin(angle) * r, y, CENTER.z - Math.cos(angle) * r]
  const deck = (r0: number, dr: number, y0: number, dy: number, rows: number) => {
    for (let i = 0; i < rows; i++) {
      const r = r0 + i * dr
      const y = y0 + i * dy
      for (let s = 0; s < segs; s++) {
        const a0 = -ARC - 0.04 + ((ARC + 0.04) * 2 * s) / segs
        const a1 = -ARC - 0.04 + ((ARC + 0.04) * 2 * (s + 1)) / segs
        quad(at(a0, r - dr / 2, y), at(a1, r - dr / 2, y), at(a1, r + dr / 2, y), at(a0, r + dr / 2, y))
        quad(at(a0, r - dr / 2, y - dy), at(a1, r - dr / 2, y - dy), at(a1, r - dr / 2, y), at(a0, r - dr / 2, y))
      }
    }
  }
  deck(37, 1.3, 1.4, 0.62, 18)
  deck(64, 1.25, 16.5, 0.72, 14)
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.computeVertexNormals()
  return geo
}

/* ------------------------------------------------------------------ */
/* LED ribbon rings: round-pixel mask, flowing gradient, chase and text-like blocks */
/* ------------------------------------------------------------------ */

const ribbonVertex = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`
const ribbonFragment = /* glsl */ `
  uniform float uTime;
  uniform float uLight;
  uniform float uCols;
  uniform float uRows;
  uniform float uSpeed;
  uniform vec3 uA;
  uniform vec3 uB;
  varying vec2 vUv;
  void main() {
    vec2 g = vec2(vUv.x * uCols, vUv.y * uRows);
    vec2 id = floor(g);
    float px = smoothstep(0.5, 0.2, length(fract(g) - 0.5));
    float u = vUv.x;
    float flow = sin(u * 38.0 - uTime * uSpeed) * 0.5 + 0.5;
    float flow2 = sin(u * 13.0 + uTime * uSpeed * 0.6 + id.y * 0.7) * 0.5 + 0.5;
    float sel = smoothstep(0.3, 0.7, flow * 0.6 + flow2 * 0.4);
    vec3 base = mix(uA, uB, sel);
    float chase = smoothstep(0.93, 1.0, sin(u * 22.0 - uTime * uSpeed * 1.7 + id.y * 0.35));
    float block = step(0.64, fract(sin(floor(u * uCols * 0.05 - uTime * uSpeed * 0.2) * 91.7) * 437.5));
    vec3 col = base * (0.25 + 0.6 * uLight) + chase * vec3(1.0, 0.92, 0.8) * 0.9 * uLight + block * uB * 0.45 * uLight;
    gl_FragColor = vec4(col * px * 0.7, 1.0);
    #include <colorspace_fragment>
  }
`

function RibbonRing({
  rig,
  radius,
  y,
  height,
  speed,
  flip = false,
}: {
  rig: Rig
  radius: number
  y: number
  height: number
  speed: number
  flip?: boolean
}) {
  const material = useMemo(() => {
    const pitch = 0.3
    return new THREE.ShaderMaterial({
      vertexShader: ribbonVertex,
      fragmentShader: ribbonFragment,
      uniforms: {
        uTime: { value: 0 },
        uLight: { value: 0 },
        uCols: { value: Math.round((ARC * 2 * radius) / pitch) },
        uRows: { value: Math.max(2, Math.round(height / pitch)) },
        uSpeed: { value: speed },
        uA: { value: new THREE.Color(flip ? PALETTE.solar : PALETTE.lumenDeep) },
        uB: { value: new THREE.Color(flip ? PALETTE.lumen : PALETTE.solar) },
      },
      side: THREE.DoubleSide,
      toneMapped: false,
    })
  }, [radius, height, speed, flip])
  useEffect(() => () => material.dispose(), [material])
  useFrame(() => {
    material.uniforms.uTime.value = rig.clock
    material.uniforms.uLight.value = rig.light
  })
  return (
    <mesh material={material} position={[0, y, CENTER.z]} rotation={[0, Math.PI - ARC, 0]}>
      <cylinderGeometry args={[radius, radius, height, 160, 1, true, 0, ARC * 2]} />
    </mesh>
  )
}

/* ------------------------------------------------------------------ */
/* Volumetric beams                                                    */
/* ------------------------------------------------------------------ */

const beamVertex = /* glsl */ `
  varying float vT;
  varying float vFacing;
  void main() {
    vT = uv.y;
    vec3 n = normalize(normalMatrix * normal);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vFacing = abs(dot(n, normalize(-mv.xyz)));
    gl_Position = projectionMatrix * mv;
  }
`
const beamFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  varying float vT;
  varying float vFacing;
  void main() {
    float a = pow(vT, 1.5) * pow(vFacing, 1.6) * uIntensity;
    gl_FragColor = vec4(uColor * a, a);
  }
`

type BeamSpec = { pos: [number, number, number]; aim: [number, number]; color: string; speed: number; amp: number; phase: number; len: number }

const RIG_Y = 15
const RIG_BEAMS: BeamSpec[] = Array.from({ length: 12 }, (_, i) => {
  const side = i % 2 ? 1 : -1
  const k = Math.floor(i / 2)
  return {
    pos: [side * (4 + k * 2.4), RIG_Y - 0.6, -40 - k * 4.6] as [number, number, number],
    aim: [0.3 + k * 0.11, -side * 0.24] as [number, number],
    color: [PALETTE.solar, PALETTE.lumen, PALETTE.white][i % 3],
    speed: 0.32 + k * 0.05,
    amp: 0.36,
    phase: i * 1.37,
    len: 66,
  }
})

const BEAMS: BeamSpec[] = [
  { pos: [-9, 13, -44], aim: [0.9, -0.25], color: PALETTE.lumen, speed: 0.45, amp: 0.35, phase: 0, len: 60 },
  { pos: [9, 13, -44], aim: [0.9, 0.25], color: PALETTE.solar, speed: 0.4, amp: 0.35, phase: 1.7, len: 60 },
  { pos: [-4, 13, -45], aim: [1.05, -0.1], color: PALETTE.white, speed: 0.55, amp: 0.25, phase: 3.1, len: 55 },
  { pos: [4, 13, -45], aim: [1.05, 0.1], color: PALETTE.lumen, speed: 0.5, amp: 0.28, phase: 4.4, len: 55 },
  { pos: [-30, 36, -80], aim: [-0.55, 0.6], color: PALETTE.solar, speed: 0.3, amp: 0.3, phase: 0.8, len: 70 },
  { pos: [30, 36, -80], aim: [-0.55, -0.6], color: PALETTE.lumen, speed: 0.33, amp: 0.3, phase: 2.6, len: 70 },
  { pos: [0, 38, -95], aim: [-0.75, 0], color: PALETTE.white, speed: 0.22, amp: 0.18, phase: 5.2, len: 75 },
  ...RIG_BEAMS,
]

function Beams({ rig, quality }: { rig: Rig; quality: Quality }) {
  const specs = useMemo(() => (quality === 'high' ? BEAMS : BEAMS.filter((_, i) => i < 7 || i % 2 === 0)), [quality])
  const groups = useRef<(THREE.Group | null)[]>([])
  const items = useMemo(
    () =>
      specs.map((b) => {
        const geo = new THREE.CylinderGeometry(0.12, b.len * 0.085, b.len, 28, 1, true)
        geo.translate(0, -b.len / 2, 0)
        const mat = new THREE.ShaderMaterial({
          vertexShader: beamVertex,
          fragmentShader: beamFragment,
          uniforms: { uColor: { value: new THREE.Color(b.color) }, uIntensity: { value: 0 } },
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
        })
        return { geo, mat }
      }),
    [specs],
  )
  useEffect(() => () => items.forEach(({ geo, mat }) => (geo.dispose(), mat.dispose())), [items])
  useFrame(() => {
    const motion = rig.reducedMotion ? 0.3 : 1
    specs.forEach((b, i) => {
      const g = groups.current[i]
      if (!g) return
      const t = rig.clock * b.speed + b.phase
      g.rotation.x = b.aim[0] + Math.sin(t) * b.amp * motion
      g.rotation.z = b.aim[1] + Math.cos(t * 0.8) * b.amp * motion
      items[i].mat.uniforms.uIntensity.value = (0.07 + rig.light * 0.24) * (0.75 + 0.25 * Math.sin(t * 2.3))
    })
  })
  return specs.map((b, i) => (
    <group
      key={i}
      position={b.pos}
      ref={(g) => {
        groups.current[i] = g
      }}
    >
      <mesh geometry={items[i].geo} material={items[i].mat} frustumCulled={false} renderOrder={2} />
    </group>
  ))
}

/* ------------------------------------------------------------------ */
/* Screens                                                             */
/* ------------------------------------------------------------------ */

function Screens({ rig }: { rig: Rig }) {
  const texture = useMemo(() => createLedTexture(), [])
  const refs = useRef<(THREE.Mesh | null)[]>([])
  const placements = useMemo(() => {
    return [0, -1.2, 1.2].map((a, i) => {
      const r = i === 0 ? 96 : 88
      return {
        pos: new THREE.Vector3(Math.sin(a) * r, i === 0 ? 27 : 25, CENTER.z - Math.cos(a) * r),
        size: (i === 0 ? [30, 15] : [20, 10]) as [number, number],
      }
    })
  }, [])
  useEffect(() => {
    refs.current.forEach((m) => m?.lookAt(0, 14, CENTER.z))
  }, [])
  useEffect(() => () => texture?.dispose(), [texture])
  useFrame(() => {
    if (!texture) return
    const frame = Math.floor(rig.clock / 3.2) % 2
    texture.offset.y = frame === 0 ? 0.5 : 0
  })
  if (!texture) return null
  return placements.map((p, i) => (
    <group key={i}>
      <mesh
        ref={(m) => {
          refs.current[i] = m
        }}
        position={p.pos}
      >
        <planeGeometry args={p.size} />
        <meshBasicMaterial map={texture} color="#d9cfe6" toneMapped={false} />
      </mesh>
    </group>
  ))
}

/* ------------------------------------------------------------------ */
/* Roof and lighting rig                                               */
/* ------------------------------------------------------------------ */

const RING_R = 52
const RING_Y = 27
const ROOF_Y = 41

function RoofTruss() {
  const span = useMemo(() => trussGeometry(80, 0.9), [])
  const radial = useMemo(() => trussGeometry(84, 1.1), [])
  const rig = useMemo(() => trussGeometry(26, 0.45), [])
  const mat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#5a5762', roughness: 0.45, metalness: 0.8, emissive: '#1a1426', emissiveIntensity: 0.7 }),
    [],
  )
  const fixture = useMemo(() => new THREE.MeshBasicMaterial({ color: PALETTE.white, toneMapped: false }), [])
  return (
    <group>
      {[-60, -75, -90].map((z) => (
        <mesh key={z} geometry={span} material={mat} position={[0, 36, z]} rotation={[0, 0, Math.PI / 2]} />
      ))}
      {[-18, 18].map((x) => (
        <mesh key={x} geometry={span} material={mat} position={[x, 36.5, -78]} rotation={[Math.PI / 2, 0, 0]} />
      ))}
      {Array.from({ length: 9 }, (_, i) => {
        const a = (i / 9) * Math.PI
        return (
          <mesh
            key={i}
            geometry={radial}
            material={mat}
            position={[0, ROOF_Y, CENTER.z]}
            rotation={[0, a, Math.PI / 2]}
          />
        )
      })}
      {[-38.5, -44].map((z) => (
        <group key={z}>
          <mesh geometry={rig} material={mat} position={[0, 13.4, z]} rotation={[0, 0, Math.PI / 2]} />
          {Array.from({ length: 9 }, (_, i) => (
            <mesh key={i} material={fixture} position={[-11 + i * 2.75, 13.05, z]} rotation={[Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.16, 12]} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  )
}

type FixtureSpot = { x: number; y: number; z: number; tone: 0 | 1 | 2 }

/** Main lighting rig above the floor crowd plus an arc truss ring, both studded with moving-head fixtures. */
function StageRig({ rig }: { rig: Rig }) {
  const span = useMemo(() => trussGeometry(30, 0.75), [])
  const cross = useMemo(() => trussGeometry(24, 0.7), [])
  const ringSeg = useMemo(() => trussGeometry((2 * RING_R * Math.sin(Math.PI / 30)) + 0.2, 0.9), [])
  const mat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#5a5762', roughness: 0.45, metalness: 0.8, emissive: '#1a1426', emissiveIntensity: 0.7 }),
    [],
  )
  const ringAngles = useMemo(() => {
    const out: number[] = []
    const total = 30
    for (let i = 0; i < total; i++) {
      const a = -ARC - 0.3 + ((ARC + 0.3) * 2 * (i + 0.5)) / total
      out.push(a)
    }
    return out
  }, [])

  const fixtures = useMemo(() => {
    const list: FixtureSpot[] = []
    for (const x of [-9, 9]) for (let z = -37; z > -65; z -= 2.6) list.push({ x, y: RIG_Y - 0.55, z, tone: ((Math.round(z) + (x > 0 ? 1 : 0)) % 3 + 3) % 3 as 0 | 1 | 2 })
    for (const z of [-38, -46, -54, -62]) for (let x = -8; x <= 8; x += 3.2) list.push({ x, y: RIG_Y - 0.55, z, tone: (Math.round(x) + 9) % 3 as 0 | 1 | 2 })
    ringAngles.forEach((a, i) => {
      for (const off of [-0.035, 0.035]) {
        const aa = a + off
        list.push({ x: Math.sin(aa) * RING_R, y: RING_Y - 0.6, z: CENTER.z - Math.cos(aa) * RING_R, tone: ((i + (off > 0 ? 1 : 0)) % 3) as 0 | 1 | 2 })
      }
    })
    return list
  }, [ringAngles])

  const housingRef = useRef<THREE.InstancedMesh>(null)
  const lensRef = useRef<THREE.InstancedMesh>(null)

  useEffect(() => {
    const housing = housingRef.current
    const lens = lensRef.current
    if (!housing || !lens) return
    const m = new THREE.Matrix4()
    const palette = [new THREE.Color(PALETTE.solar), new THREE.Color(PALETTE.lumen), new THREE.Color(PALETTE.white)]
    fixtures.forEach((f, i) => {
      m.makeTranslation(f.x, f.y, f.z)
      housing.setMatrixAt(i, m)
      m.makeTranslation(f.x, f.y - 0.38, f.z)
      lens.setMatrixAt(i, m)
      lens.setColorAt(i, palette[f.tone].clone().multiplyScalar(2))
    })
    housing.instanceMatrix.needsUpdate = true
    lens.instanceMatrix.needsUpdate = true
    if (lens.instanceColor) lens.instanceColor.needsUpdate = true
    housing.computeBoundingSphere()
    lens.computeBoundingSphere()
  }, [fixtures])

  const lensMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), [])
  const housingMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#15131a', roughness: 0.5, metalness: 0.7 }), [])
  useEffect(() => () => (lensMat.dispose(), housingMat.dispose()), [lensMat, housingMat])
  useFrame(() => {
    const flicker = 0.55 + rig.light * 0.45
    lensMat.color.setScalar(flicker)
  })

  return (
    <group>
      {[-9, 9].map((x) => (
        <mesh key={x} geometry={span} material={mat} position={[x, RIG_Y, -50]} rotation={[Math.PI / 2, 0, 0]} />
      ))}
      {[-38, -46, -54, -62].map((z) => (
        <mesh key={z} geometry={cross} material={mat} position={[0, RIG_Y, z]} rotation={[0, 0, Math.PI / 2]} />
      ))}
      {ringAngles.map((a) => (
        <mesh
          key={a}
          geometry={ringSeg}
          material={mat}
          position={[Math.sin(a) * RING_R, RING_Y, CENTER.z - Math.cos(a) * RING_R]}
          rotation={[0, -a, Math.PI / 2]}
        />
      ))}
      <instancedMesh ref={housingRef} args={[undefined, undefined, fixtures.length]} material={housingMat} frustumCulled={false}>
        <boxGeometry args={[0.5, 0.7, 0.5]} />
      </instancedMesh>
      <instancedMesh ref={lensRef} args={[undefined, undefined, fixtures.length]} material={lensMat} frustumCulled={false}>
        <sphereGeometry args={[0.17, 8, 6]} />
      </instancedMesh>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* Stage floor: scuffed panels break the reflection into soft, scattered highlights */
/* ------------------------------------------------------------------ */

function createFloorRoughness() {
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const rand = seeded(17)
  ctx.fillStyle = 'rgb(200,200,200)'
  ctx.fillRect(0, 0, size, size)
  for (let i = 0; i < 1800; i++) {
    const v = 150 + Math.floor(rand() * 105)
    ctx.strokeStyle = `rgba(${v},${v},${v},${0.1 + rand() * 0.25})`
    ctx.lineWidth = 0.6 + rand() * 1.4
    const x = rand() * size
    const y = rand() * size
    const len = 8 + rand() * 60
    const ang = (rand() - 0.5) * 0.5
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len)
    ctx.stroke()
  }
  ctx.strokeStyle = 'rgb(255,255,255)'
  ctx.lineWidth = 3
  ctx.strokeRect(0, 0, size, size)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.NoColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(12, 4)
  tex.anisotropy = 4
  return tex
}

function StageDeck({ quality }: { quality: Quality }) {
  const depth = STAIR_END - STAGE_FRONT
  const midZ = (STAIR_END + STAGE_FRONT) / 2
  const roughnessMap = useMemo(() => createFloorRoughness(), [])
  useEffect(() => () => roughnessMap?.dispose(), [roughnessMap])
  return (
    <group>
      <mesh position={[0, STAGE_Y / 2, midZ]} receiveShadow>
        <boxGeometry args={[36, STAGE_Y, depth]} />
        <meshStandardMaterial color="#09080b" roughness={0.7} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, STAGE_Y + 0.003, midZ]} receiveShadow>
        <planeGeometry args={[36, depth]} />
        {quality === 'high' ? (
          <MeshReflectorMaterial
            resolution={512}
            mixBlur={1.8}
            mixStrength={1.5}
            blur={[700, 220]}
            roughness={0.8}
            roughnessMap={roughnessMap ?? undefined}
            depthScale={0.6}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.2}
            color="#0d0b11"
            metalness={0.35}
            mirror={0.3}
          />
        ) : (
          <meshStandardMaterial color="#0d0b11" roughness={0.5} metalness={0.4} roughnessMap={roughnessMap ?? undefined} />
        )}
      </mesh>
      <mesh position={[0, STAGE_Y - 0.12, STAGE_FRONT - 0.02]}>
        <boxGeometry args={[36, 0.07, 0.04]} />
        <meshBasicMaterial color={PALETTE.solar} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.01, CENTER.z - 2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[70, 4]} />
        <meshStandardMaterial color="#0a090d" roughness={0.9} />
      </mesh>
    </group>
  )
}

function Shell() {
  const tiers = useMemo(() => tierGeometry(), [])
  useEffect(() => () => tiers.dispose(), [tiers])
  return (
    <group>
      <mesh geometry={tiers}>
        <meshStandardMaterial color="#1a1620" roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, -70]}>
        <planeGeometry args={[220, 120]} />
        <meshStandardMaterial color="#0b0a0e" roughness={0.75} />
      </mesh>
      <mesh position={[0, 22, CENTER.z]}>
        <cylinderGeometry args={[100, 100, 48, 48, 1, true]} />
        <meshBasicMaterial color="#07060a" side={THREE.BackSide} />
      </mesh>
      <mesh position={[0, 46, CENTER.z]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[101, 48]} />
        <meshStandardMaterial color="#18131f" roughness={1} side={THREE.DoubleSide} />
      </mesh>
    </group>
  )
}

function ArenaLights({ rig }: { rig: Rig }) {
  const a = useRef<THREE.SpotLight>(null)
  const b = useRef<THREE.SpotLight>(null)
  const follow = useRef<THREE.SpotLight>(null)
  const hemi = useRef<THREE.HemisphereLight>(null)
  const roofLumen = useRef<THREE.PointLight>(null)
  const roofSolar = useRef<THREE.PointLight>(null)
  const stageTarget = useMemo(() => {
    const o = new THREE.Object3D()
    o.position.set(0, STAGE_Y, -41)
    return o
  }, [])
  useFrame(() => {
    const l = rig.light
    const t = rig.clock
    if (a.current) a.current.intensity = l * (900 + 200 * Math.sin(t * 1.4))
    if (b.current) b.current.intensity = l * (900 + 200 * Math.sin(t * 1.1 + 2))
    if (follow.current) follow.current.intensity = l * 3200
    if (hemi.current) hemi.current.intensity = 0.1 + l * 0.42
    if (roofLumen.current) roofLumen.current.intensity = l * 1500
    if (roofSolar.current) roofSolar.current.intensity = l * 1500
  })
  return (
    <>
      <primitive object={stageTarget} />
      <hemisphereLight ref={hemi} args={[PALETTE.lumen, '#120d08', 0.1]} />
      <pointLight ref={roofLumen} color={PALETTE.lumen} position={[-24, 38, -72]} distance={85} decay={2} />
      <pointLight ref={roofSolar} color={PALETTE.solar} position={[24, 38, -72]} distance={85} decay={2} />
      <spotLight ref={a} color={PALETTE.lumen} position={[-8, 13, -44]} target={stageTarget} angle={0.5} penumbra={0.85} distance={40} decay={1.7} />
      <spotLight ref={b} color={PALETTE.solar} position={[8, 13, -44]} target={stageTarget} angle={0.5} penumbra={0.85} distance={40} decay={1.7} />
      <spotLight ref={follow} color={PALETTE.white} position={[0, 30, -108]} target={stageTarget} angle={0.2} penumbra={0.95} distance={140} decay={1.6} />
    </>
  )
}

export function Arena({ rig, quality }: { rig: Rig; quality: Quality }) {
  return (
    <group>
      <Shell />
      <StageDeck quality={quality} />
      <RibbonRing rig={rig} radius={61.6} y={13.8} height={2.6} speed={1.1} />
      <RibbonRing rig={rig} radius={36.1} y={0.75} height={1.2} speed={1.6} flip />
      <RibbonRing rig={rig} radius={82.5} y={29.4} height={2.4} speed={0.8} />
      <RoofTruss />
      <StageRig rig={rig} />
      <Screens rig={rig} />
      <Crowd rig={rig} quality={quality} />
      <Beams rig={rig} quality={quality} />
      <ArenaLights rig={rig} />
    </group>
  )
}
