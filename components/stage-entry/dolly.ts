/**
 * One continuous dolly for the whole approach (backstage -> stairs -> stage).
 * Velocity is built from smoothstep ramps, so the camera accelerates from rest,
 * slows for the stairs and decelerates into the stage without a single hard stop.
 */
export const DOLLY = { start: 2, end: 16, z0: -4, z1: -38.5 }

const DURATION = DOLLY.end - DOLLY.start
const KEYS: [number, number][] = [
  [0, 0],
  [1.8, 1],
  [8, 1],
  [10.4, 0.56],
  [12.6, 0.56],
  [DURATION, 0],
]

function smoothstep(a: number, b: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

function velocity(s: number) {
  for (let i = 0; i < KEYS.length - 1; i++) {
    const [t0, v0] = KEYS[i]
    const [t1, v1] = KEYS[i + 1]
    if (s <= t1) return v0 + (v1 - v0) * smoothstep(t0, t1, s)
  }
  return 0
}

const STEPS = 1400
const cumulative = (() => {
  const table = new Float32Array(STEPS + 1)
  for (let i = 1; i <= STEPS; i++) table[i] = table[i - 1] + velocity(((i - 0.5) / STEPS) * DURATION)
  const total = table[STEPS]
  for (let i = 0; i <= STEPS; i++) table[i] /= total
  return table
})()

/** GSAP ease: normalized time -> normalized distance along the dolly. */
export function dollyEase(t: number) {
  const x = Math.min(1, Math.max(0, t)) * STEPS
  const i = Math.min(STEPS - 1, Math.floor(x))
  return cumulative[i] + (cumulative[i + 1] - cumulative[i]) * (x - i)
}

/** Absolute timeline second at which the dolly passes a given z. */
export function timeAtZ(z: number) {
  const f = Math.min(1, Math.max(0, (DOLLY.z0 - z) / (DOLLY.z0 - DOLLY.z1)))
  let lo = 0
  let hi = STEPS
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (cumulative[mid] < f) lo = mid
    else hi = mid
  }
  return DOLLY.start + (hi / STEPS) * DURATION
}
