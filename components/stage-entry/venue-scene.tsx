'use client'

import { Component, useEffect, useRef, type ReactNode } from 'react'
import { createRoot, extend, useFrame, useThree } from '@react-three/fiber'
import { watchViewportSize } from '@/lib/viewport-size'
import { Sparkles } from '@react-three/drei'
import * as THREE from 'three'
import { Arena } from './arena'
import { Backstage } from './backstage'
import { EYE, PALETTE, STAIR_END, floorY, stepIndex, type Quality, type Rig } from './rig'

function CameraRig({ rig }: { rig: Rig }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const look = useRef({ x: 0, y: 0 })
  const lastStep = useRef(-1)
  const smoothY = useRef<number | null>(null)

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05)
    if (!rig.paused) rig.clock += delta
    const ease = 1 - Math.exp(-delta * 3)
    const sway = rig.reducedMotion ? 0 : rig.sway
    look.current.x += (rig.pointerX * sway - look.current.x) * ease
    look.current.y += (rig.pointerY * sway - look.current.y) * ease

    const stride = -rig.z * ((Math.PI * 2) / 1.5)
    const walk = rig.reducedMotion ? 0 : rig.walk
    const targetY = EYE + floorY(rig.z) + Math.abs(Math.sin(stride)) * 0.03 * walk
    // Damped height so each stair riser lifts the camera softly instead of stepping it.
    smoothY.current = smoothY.current === null ? targetY : smoothY.current + (targetY - smoothY.current) * (1 - Math.exp(-delta * 7))
    camera.position.set(rig.x + Math.sin(stride) * 0.014 * walk, smoothY.current, rig.z)
    camera.rotation.order = 'YXZ'
    camera.rotation.y = rig.yaw - look.current.x * 0.09
    // A small portrait-only upward aim lowers the stage in the tall viewport.
    // Desktop follows the untouched original rig.
    const portrait = camera.aspect < 1 && window.innerWidth <= 767
    camera.rotation.x = rig.pitch - look.current.y * 0.055 + (portrait ? 0.10 : 0)
    camera.rotation.z = Math.sin(stride * 0.5) * 0.0035 * walk
    if (Math.abs(camera.fov - rig.fov) > 0.01) {
      camera.fov = rig.fov
      camera.updateProjectionMatrix()
    }

    const step = stepIndex(rig.z)
    if (step !== lastStep.current) {
      if (step > lastStep.current && step >= 0) rig.onStep?.(step)
      lastStep.current = step
    }
  })
  return null
}

function SceneAtmosphere({ rig }: { rig: Rig }) {
  const scene = useThree((s) => s.scene)
  useEffect(() => {
    scene.background = new THREE.Color('#07060a')
    scene.fog = new THREE.FogExp2('#0b0812', 0.03)
    return () => {
      scene.fog = null
    }
  }, [scene])
  useFrame(() => {
    const fog = scene.fog as THREE.FogExp2 | null
    if (fog) fog.density = THREE.MathUtils.lerp(0.045, 0.0105, rig.reveal)
    if (fog) fog.color.set('#0b0812')
  })
  return null
}

/** Compiles every shader up front, then reports ready after two painted frames. */
function Ready({ onReady }: { onReady: () => void }) {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  useEffect(() => {
    let raf = 0
    try {
      gl.compile(scene, camera)
    } catch (error) {
      console.error('[VenueScene] Shader compilation failed:', error)
    }
    raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(onReady)
    })
    return () => cancelAnimationFrame(raf)
  }, [camera, gl, onReady, scene])
  return null
}

function ContextLifecycle({ onLost }: { onLost: () => void }) {
  const gl = useThree((s) => s.gl)
  const setFrameloop = useThree((s) => s.setFrameloop)
  const invalidate = useThree((s) => s.invalidate)

  useEffect(() => {
    const canvas = gl.domElement
    let recoveryTimer = 0
    const handleLost = (event: Event) => {
      event.preventDefault()
      console.error('[VenueScene] WebGL context lost:', event)
      setFrameloop('never')
      window.clearTimeout(recoveryTimer)
      recoveryTimer = window.setTimeout(onLost, 4500)
    }
    const handleRestored = () => {
      window.clearTimeout(recoveryTimer)
      console.info('[VenueScene] WebGL context restored')
      setFrameloop('always')
      invalidate()
    }
    canvas.addEventListener('webglcontextlost', handleLost)
    canvas.addEventListener('webglcontextrestored', handleRestored)
    return () => {
      window.clearTimeout(recoveryTimer)
      canvas.removeEventListener('webglcontextlost', handleLost)
      canvas.removeEventListener('webglcontextrestored', handleRestored)
    }
  }, [gl, invalidate, onLost, setFrameloop])
  return null
}

export function VenueScene({
  rig,
  quality,
  onReady,
  onLost,
}: {
  rig: Rig
  quality: Quality
  onReady: () => void
  onLost: () => void
}) {
  const hostRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    // A new physical canvas for every mount prevents a delayed R3F disposal
    // from touching a new renderer (including React Strict Mode remounts).
    const canvas = document.createElement('canvas')
    canvas.className = 'stage-canvas-surface'
    canvas.setAttribute('aria-hidden', 'true')
    host.appendChild(canvas)
    extend({
      AmbientLight: THREE.AmbientLight,
      HemisphereLight: THREE.HemisphereLight,
      PointLight: THREE.PointLight,
      SpotLight: THREE.SpotLight,
      Group: THREE.Group,
      Mesh: THREE.Mesh,
      InstancedMesh: THREE.InstancedMesh,
      Points: THREE.Points,
      BufferGeometry: THREE.BufferGeometry,
      BufferAttribute: THREE.BufferAttribute,
      BoxGeometry: THREE.BoxGeometry,
      CircleGeometry: THREE.CircleGeometry,
      CylinderGeometry: THREE.CylinderGeometry,
      PlaneGeometry: THREE.PlaneGeometry,
      SphereGeometry: THREE.SphereGeometry,
      MeshBasicMaterial: THREE.MeshBasicMaterial,
      MeshStandardMaterial: THREE.MeshStandardMaterial,
    })
    const root = createRoot(canvas)
    let disposed = false
    let failed = false
    let started = false
    let width = 0
    let height = 0
    let setSize: ((width: number, height: number, top?: number, left?: number) => void) | undefined
    let setup: Promise<void> | undefined
    const fail = (error?: unknown) => {
      if (disposed || failed) return
      failed = true
      window.clearTimeout(readyTimeout)
      if (error) console.error('[VenueScene] Renderer failed:', error)
      onLost()
    }
    const ready = () => {
      if (disposed || failed) return
      window.clearTimeout(readyTimeout)
      onReady()
    }
    const readyTimeout = window.setTimeout(() => fail(new Error('3D venue did not become ready')), 8000)

    const resize = (w: number, h: number) => {
      width = w
      height = h
      if (disposed || failed) return
      if (setSize) {
        setSize(w, h)
        return
      }
      if (started) return
      started = true
      setup = (async () => {
        try {
          await root.configure({
            size: { width: w, height: h, top: 0, left: 0 },
            dpr: quality === 'high' ? [1, 1.5] : [1, 1.15],
            shadows: quality === 'high',
            gl: { antialias: quality === 'high', powerPreference: 'high-performance', alpha: false, failIfMajorPerformanceCaveat: false },
            camera: { fov: rig.fov, near: 0.1, far: 260, position: [0, EYE, rig.z] },
            onCreated: (state) => {
              if (disposed || failed) return
              state.gl.toneMapping = THREE.ACESFilmicToneMapping
              state.gl.toneMappingExposure = 1.05
              setSize = state.setSize
              if (width !== w || height !== h) state.setSize(width, height)
            },
          })
          if (disposed || failed) return
          root.render(
            <CanvasBoundary onError={fail}>
              <ContextLifecycle onLost={fail} />
              <SceneAtmosphere rig={rig} />
              <CameraRig rig={rig} />
              <ambientLight intensity={0.05} color={PALETTE.lumen} />
              <Backstage rig={rig} quality={quality} />
              <Arena rig={rig} quality={quality} />
              <Sparkles count={quality === 'high' ? 140 : 60} scale={[6, 6, 30]} position={[0, 3, -12]} size={1.6} speed={0.18} opacity={0.35} color={PALETTE.bone} noise={0.6} />
              <Sparkles count={quality === 'high' ? 260 : 90} scale={[60, 20, 40]} position={[0, 9, STAIR_END - 30]} size={3} speed={0.12} opacity={0.22} color={PALETTE.lumen} noise={1} />
              <Ready onReady={ready} />
            </CanvasBoundary>,
          )
        } catch (error) {
          fail(error)
        }
      })()
    }
    const stopResize = watchViewportSize(host, resize)

    return () => {
      disposed = true
      window.clearTimeout(readyTimeout)
      stopResize()
      canvas.remove()
      // Let an in-flight asynchronous configure finish before disposing its root.
      const dispose = () => {
        try { root.unmount() } catch (error) { console.warn('[VenueScene] Cleanup failed:', error) }
      }
      if (setup) void setup.then(dispose, dispose)
      else dispose()
    }
  }, [rig, quality, onReady, onLost])

  return <div ref={hostRef} className="stage-canvas" aria-hidden="true" />
}

/** WebGL can pass a feature probe yet still fail at renderer creation; drop to the 2D fallback instead of crashing. */
class CanvasBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: Error) {
    console.error('[VenueScene] Rendering failed:', error)
    this.props.onError()
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}
