export const PALETTE = {
  ink: '#0d0a12',
  bone: '#efe8dc',
  lumen: '#a98be8',
  lumenDeep: '#5b3fb0',
  solar: '#e3b24f',
  white: '#fff6e8',
} as const

export const EYE = 1.65
export const STAIR_START = -27.5
export const STEP_DEPTH = 0.85
export const STEP_RISE = 0.3
export const STEPS = 8
export const STAGE_Y = STEP_RISE * STEPS
export const STAIR_END = STAIR_START - STEP_DEPTH * STEPS
export const STAGE_FRONT = -47

export type Quality = 'high' | 'low'

/** Mutable camera + scene state written by the GSAP timeline and read every frame. */
export type Rig = {
  z: number
  x: number
  yaw: number
  pitch: number
  fov: number
  /** 0..1 strength of the walking bob */
  walk: number
  /** 0..1 how much pointer input steers the view */
  sway: number
  /** 0..1 arena light level */
  light: number
  /** 0..1 foreground curtains/truss pushed out of view */
  reveal: number
  /** 0..1 focus pull: 1 = fully defocused */
  blur: number
  pointerX: number
  pointerY: number
  paused: boolean
  reducedMotion: boolean
  clock: number
  onStep?: (index: number) => void
}

export function createRig(reducedMotion: boolean): Rig {
  return {
    z: -3.2,
    x: 0,
    yaw: 0,
    pitch: -0.02,
    fov: 52,
    walk: 0,
    sway: 0.4,
    light: 0,
    reveal: 0,
    blur: 1,
    pointerX: 0,
    pointerY: 0,
    paused: false,
    reducedMotion,
    clock: 0,
  }
}

function smoothstep(a: number, b: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** Height of the walkable floor under the camera, easing up over each riser. */
export function floorY(z: number) {
  if (z >= STAIR_START) return 0
  const d = (STAIR_START - z) / STEP_DEPTH
  if (d >= STEPS) return STAGE_Y
  const n = Math.floor(d)
  return STEP_RISE * (n + smoothstep(0, 0.45, d - n))
}

export function stepIndex(z: number) {
  if (z >= STAIR_START) return -1
  return Math.min(STEPS, Math.floor((STAIR_START - z) / STEP_DEPTH))
}

/** Deterministic PRNG so the venue layout is identical on every replay. */
export function seeded(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
