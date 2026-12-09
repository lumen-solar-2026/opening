'use client'

import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { PALETTE, STAGE_Y, STAIR_END, STAIR_START, STEPS, STEP_DEPTH, STEP_RISE, seeded, type Quality, type Rig } from './rig'

const CORRIDOR_END = STAIR_START - 0.2

/** Pleated velvet: two fold harmonics, uneven drape, and per-vertex shading so valleys read dark and ridges catch light. */
function curtainGeometry(width: number, height: number, folds: number, depth: number) {
  const geo = new THREE.PlaneGeometry(width, height, Math.max(64, folds * 12), 8)
  const pos = geo.attributes.position
  const colors = new Float32Array(pos.count * 3)
  for (let i = 0; i < pos.count; i++) {
    const u = (pos.getX(i) + width / 2) / width
    const v = (pos.getY(i) + height / 2) / height
    const warp = Math.sin(u * 5.3) * 0.8
    const main = Math.sin(u * folds * Math.PI * 2 + warp)
    const fine = Math.sin(u * folds * Math.PI * 2 * 2.3 + 1.7) * 0.28
    const drape = 1 + 0.25 * Math.sin(u * 17.3) + 0.12 * Math.sin(v * 3.1 + u * 9)
    pos.setZ(i, (main + fine) * depth * drape)
    const ridge = 0.5 + 0.5 * main
    const hem = 0.62 + 0.38 * THREE.MathUtils.smoothstep(v, 0, 0.45)
    const shade = (0.22 + ridge * 0.95 + fine * 0.12) * hem
    colors[i * 3] = shade
    colors[i * 3 + 1] = shade
    colors[i * 3 + 2] = shade
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  return geo
}

/** Box truss section along +Y: four chords plus zig-zag lacing on every face. */
export function trussGeometry(length: number, size: number) {
  const parts: THREE.BufferGeometry[] = []
  const h = size / 2
  const corners: [number, number][] = [[-h, -h], [h, -h], [h, h], [-h, h]]
  for (const [x, z] of corners) {
    const chord = new THREE.CylinderGeometry(0.028, 0.028, length, 6, 1, true)
    chord.translate(x, 0, z)
    parts.push(chord)
  }
  const bays = Math.max(2, Math.round(length / size))
  const bay = length / bays
  const diag = Math.hypot(size, bay)
  const angle = Math.atan2(size, bay)
  for (let f = 0; f < 4; f++) {
    const [ax, az] = corners[f]
    const [bx, bz] = corners[(f + 1) % 4]
    for (let b = 0; b < bays; b++) {
      const lace = new THREE.CylinderGeometry(0.014, 0.014, diag, 4, 1, true)
      const flip = b % 2 === 0 ? 1 : -1
      lace.rotateZ(angle * flip)
      const faceAngle = Math.atan2(bz - az, bx - ax)
      lace.rotateY(-faceAngle)
      lace.translate((ax + bx) / 2, -length / 2 + bay * (b + 0.5), (az + bz) / 2)
      parts.push(lace)
    }
  }
  const merged = mergeGeometries(parts)
  parts.forEach((p) => p.dispose())
  return merged
}

function useMaterials() {
  return useMemo(
    () => ({
      curtain: new THREE.MeshPhysicalMaterial({
        color: '#2b2040',
        roughness: 0.92,
        metalness: 0,
        sheen: 1,
        sheenRoughness: 0.45,
        sheenColor: new THREE.Color('#8f74d6'),
        vertexColors: true,
        side: THREE.DoubleSide,
      }),
      ceiling: new THREE.MeshStandardMaterial({ color: '#0a080d', roughness: 0.95 }),
      truss: new THREE.MeshStandardMaterial({ color: '#8d8a93', roughness: 0.38, metalness: 0.85 }),
      caseBody: new THREE.MeshStandardMaterial({ color: '#111015', roughness: 0.6, metalness: 0.2 }),
      caseEdge: new THREE.MeshStandardMaterial({ color: '#6f6c74', roughness: 0.3, metalness: 0.9 }),
      tape: new THREE.MeshBasicMaterial({ color: PALETTE.solar, toneMapped: false }),
      cable: new THREE.MeshStandardMaterial({ color: '#07060a', roughness: 0.45, metalness: 0.1 }),
      floor: new THREE.MeshStandardMaterial({ color: '#141117', roughness: 0.42, metalness: 0.35 }),
      step: new THREE.MeshStandardMaterial({ color: '#16131a', roughness: 0.55, metalness: 0.2 }),
      fixture: new THREE.MeshBasicMaterial({ color: '#fff3dc', toneMapped: false }),
    }),
    [],
  )
}

type Materials = ReturnType<typeof useMaterials>

function Truss({ geometry, material, position, rotation }: { geometry: THREE.BufferGeometry; material: THREE.Material; position: [number, number, number]; rotation?: [number, number, number] }) {
  return <mesh geometry={geometry} material={material} position={position} rotation={rotation} castShadow />
}

function RoadCase({ m, position, size, rotation = 0, tape = false }: { m: Materials; position: [number, number, number]; size: [number, number, number]; rotation?: number; tape?: boolean }) {
  const [w, h, d] = size
  return (
    <group position={[position[0], position[1] + h / 2, position[2]]} rotation={[0, rotation, 0]}>
      <mesh material={m.caseBody} castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} material={m.caseEdge} position={[0, (s * h) / 2, 0]}>
          <boxGeometry args={[w + 0.02, 0.04, d + 0.02]} />
        </mesh>
      ))}
      <mesh material={m.caseEdge} position={[0, h * 0.12, d / 2 + 0.006]}>
        <boxGeometry args={[w * 0.18, 0.05, 0.02]} />
      </mesh>
      {tape && (
        <mesh material={m.tape} position={[0, -h * 0.18, d / 2 + 0.012]}>
          <boxGeometry args={[w * 0.92, 0.035, 0.005]} />
        </mesh>
      )}
    </group>
  )
}

function Cables({ m }: { m: Materials }) {
  const geometries = useMemo(() => {
    const rand = seeded(41)
    return Array.from({ length: 6 }, (_, i) => {
      const side = i % 2 === 0 ? -1 : 1
      const baseX = side * (1.6 + rand() * 1.1)
      const pts: THREE.Vector3[] = []
      for (let z = 3; z > CORRIDOR_END; z -= 2.4) {
        pts.push(new THREE.Vector3(baseX + (rand() - 0.5) * 0.7, 0.025, z + (rand() - 0.5)))
      }
      const curve = new THREE.CatmullRomCurve3(pts)
      return new THREE.TubeGeometry(curve, pts.length * 10, 0.022 + rand() * 0.02, 6, false)
    })
  }, [])
  return geometries.map((g, i) => <mesh key={i} geometry={g} material={m.cable} receiveShadow />)
}

function WorkLight({ m, position, intensity }: { m: Materials; position: [number, number, number]; intensity: number }) {
  return (
    <group position={position}>
      <mesh material={m.caseBody}>
        <boxGeometry args={[0.5, 0.14, 0.3]} />
      </mesh>
      <mesh material={m.fixture} position={[0, -0.075, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.42, 0.22]} />
      </mesh>
      <pointLight color="#ffe2b8" intensity={intensity} distance={10} decay={2} position={[0, -0.3, 0]} />
    </group>
  )
}

/** Foreground pieces at the top of the stairs that slide out of frame when the arena opens up. */
function RevealFrame({ rig, m, truss }: { rig: Rig; m: Materials; truss: THREE.BufferGeometry }) {
  const left = useRef<THREE.Group>(null)
  const right = useRef<THREE.Group>(null)
  const maskL = useRef<THREE.Mesh>(null)
  const maskR = useRef<THREE.Mesh>(null)
  const legGeo = useMemo(() => curtainGeometry(4.6, 9, 6, 0.16), [])
  const maskGeo = useMemo(() => curtainGeometry(15, 11, 16, 0.22), [])
  useFrame(() => {
    const r = THREE.MathUtils.smootherstep(rig.reveal, 0, 1)
    if (left.current) left.current.position.x = -r * 7.5
    if (right.current) right.current.position.x = r * 7.5
    const gap = 0.55 + r * 15
    if (maskL.current) maskL.current.position.x = -7.5 - gap
    if (maskR.current) maskR.current.position.x = 7.5 + gap
  })
  return (
    <>
      <group ref={left}>
        <mesh geometry={legGeo} material={m.curtain} position={[-4.3, STAGE_Y / 2 + 3.4, STAIR_START - 3]} rotation={[0, 0.25, 0]} castShadow receiveShadow />
        <Truss geometry={truss} material={m.truss} position={[-2.65, 4.5, STAIR_START - 5.2]} />
      </group>
      <group ref={right}>
        <mesh geometry={legGeo} material={m.curtain} position={[4.3, STAGE_Y / 2 + 3.4, STAIR_START - 3]} rotation={[0, -0.25, 0]} castShadow receiveShadow />
        <Truss geometry={truss} material={m.truss} position={[2.65, 4.5, STAIR_START - 5.2]} />
      </group>
      <mesh ref={maskL} geometry={maskGeo} material={m.curtain} position={[-8, STAGE_Y + 5.5, STAIR_END - 2.2]} castShadow />
      <mesh ref={maskR} geometry={maskGeo} material={m.curtain} position={[8, STAGE_Y + 5.5, STAIR_END - 2.2]} castShadow />
    </>
  )
}

function Stairs({ m }: { m: Materials }) {
  return (
    <group>
      {Array.from({ length: STEPS }, (_, k) => {
        const h = (k + 1) * STEP_RISE
        const z = STAIR_START - (k + 0.5) * STEP_DEPTH
        return (
          <group key={k}>
            <mesh material={m.step} position={[0, h / 2, z]} receiveShadow castShadow>
              <boxGeometry args={[4.4, h, STEP_DEPTH]} />
            </mesh>
            <mesh material={m.tape} position={[0, h + 0.002, z + STEP_DEPTH / 2 - 0.04]}>
              <boxGeometry args={[4.4, 0.004, 0.05]} />
            </mesh>
          </group>
        )
      })}
      {[-1, 1].map((s) => (
        <mesh key={s} material={m.caseEdge} position={[s * 2.3, STAGE_Y / 2 + 0.95, STAIR_START - (STEPS * STEP_DEPTH) / 2]} rotation={[Math.atan2(STAGE_Y, STEPS * STEP_DEPTH), 0, 0]}>
          <boxGeometry args={[0.05, 0.05, Math.hypot(STAGE_Y, STEPS * STEP_DEPTH) + 0.4]} />
        </mesh>
      ))}
    </group>
  )
}

export function Backstage({ rig, quality }: { rig: Rig; quality: Quality }) {
  const m = useMaterials()
  const wallGeo = useMemo(() => curtainGeometry(34, 8.5, 46, 0.3), [])
  const trussTall = useMemo(() => trussGeometry(7, 0.32), [])
  const trussSpan = useMemo(() => trussGeometry(5.6, 0.32), [])
  const leak = useRef<THREE.SpotLight>(null)
  const leakGold = useRef<THREE.SpotLight>(null)
  const target = useMemo(() => {
    const o = new THREE.Object3D()
    o.position.set(0, 0.4, 0)
    return o
  }, [])

  useFrame(() => {
    const pulse = 0.85 + 0.15 * Math.sin(rig.clock * 2.1)
    if (leak.current) leak.current.intensity = (260 + rig.light * 260) * pulse
    if (leakGold.current) leakGold.current.intensity = 120 + 80 * Math.sin(rig.clock * 1.3 + 1)
  })

  const towers = [-3.5, -10.5, -17.5, -24]

  return (
    <group>
      <primitive object={target} />
      <mesh material={m.floor} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -11]} receiveShadow>
        <planeGeometry args={[9, 34]} />
      </mesh>
      <mesh material={m.curtain} geometry={wallGeo} position={[-3.3, 4.25, -11]} rotation={[0, Math.PI / 2, 0]} receiveShadow />
      <mesh material={m.curtain} geometry={wallGeo} position={[3.4, 4.25, -11]} rotation={[0, -Math.PI / 2, 0]} receiveShadow />
      <mesh material={m.ceiling} position={[0, 8.6, -11]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[9, 34]} />
      </mesh>

      {towers.map((z) => (
        <group key={z}>
          <Truss geometry={trussTall} material={m.truss} position={[-2.75, 3.5, z]} />
          <Truss geometry={trussTall} material={m.truss} position={[2.8, 3.5, z]} />
          <Truss geometry={trussSpan} material={m.truss} position={[0, 7.1, z]} rotation={[0, 0, Math.PI / 2]} />
        </group>
      ))}

      <RoadCase m={m} position={[-2.4, 0, 0.4]} size={[0.9, 1.05, 0.7]} rotation={0.1} tape />
      <RoadCase m={m} position={[-2.35, 1.05, 0.45]} size={[0.8, 0.6, 0.6]} rotation={0.05} />
      <RoadCase m={m} position={[2.3, 0, -5.4]} size={[1.2, 0.85, 0.75]} rotation={-0.2} tape />
      <RoadCase m={m} position={[-2.2, 0, -8.2]} size={[0.75, 1.3, 0.75]} rotation={0.35} />
      <RoadCase m={m} position={[2.45, 0, -13.4]} size={[0.8, 1.15, 0.8]} rotation={0.12} />
      <RoadCase m={m} position={[2.45, 1.15, -13.3]} size={[0.7, 0.55, 0.65]} rotation={0.2} tape />
      <RoadCase m={m} position={[-2.35, 0, -19.6]} size={[1.3, 0.9, 0.8]} rotation={-0.08} tape />
      <RoadCase m={m} position={[2.2, 0, -22.2]} size={[0.9, 0.7, 0.7]} rotation={0.4} />

      <Cables m={m} />

      <WorkLight m={m} position={[0, 6.8, -1]} intensity={9} />
      <WorkLight m={m} position={[0.4, 6.8, -9]} intensity={7} />
      <WorkLight m={m} position={[-0.3, 6.8, -17]} intensity={7} />
      <WorkLight m={m} position={[0, 6.8, -23.5]} intensity={6} />

      <Stairs m={m} />
      <RevealFrame rig={rig} m={m} truss={trussTall} />

      <spotLight
        ref={leak}
        color={PALETTE.lumen}
        position={[0.4, STAGE_Y + 4.5, STAIR_END - 7]}
        target={target}
        angle={0.42}
        penumbra={0.55}
        distance={70}
        decay={1.6}
        castShadow={quality === 'high'}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
      />
      <spotLight
        ref={leakGold}
        color={PALETTE.solar}
        position={[-1.4, STAGE_Y + 2.5, STAIR_END - 6]}
        target={target}
        angle={0.32}
        penumbra={0.8}
        distance={60}
        decay={1.6}
      />
    </group>
  )
}
