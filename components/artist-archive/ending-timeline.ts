import type { CastId } from '@/components/title/cast'
import { createCommentDeck } from './comment-deck'
import { RANK_IDS, votesAt } from './ending-data'
import type { CommentKind } from './live-comments-data'

export const SCENE_DURATION = 4
export const OVERLOAD_START = RANK_IDS.length * SCENE_DURATION
export const SIGNAL_START = OVERLOAD_START + 11
export const SHUTDOWN_START = OVERLOAD_START + 12.65
export const BLACKOUT_START = OVERLOAD_START + 13
export const END_TIME = OVERLOAD_START + 14

type EndingPhase = 'ranking' | 'overload' | 'signal' | 'shutdown' | 'ended'
const clamp = (n: number) => Math.max(0, Math.min(1, n))
const smooth = (n: number) => { const t = clamp(n); return t * t * (3 - 2 * t) }

export function buildEndingTimeline(root: HTMLElement, onPhase: (phase: EndingPhase) => void, onDone?: () => void, musicTime?: () => number | null, onCue?: (cue: 'comment' | 'noise') => void) {
  const all = (selector: string, scope: ParentNode = root) => Array.from(scope.querySelectorAll<HTMLElement>(selector))
  const one = (selector: string, scope: ParentNode = root) => scope.querySelector<HTMLElement>(selector)!
  const kinetic = one('[data-kinetic]')
  const red = one('[data-red]')
  const overload = one('[data-overload]')
  const cast = one('[data-overload-cast]')
  const veil = one('[data-overload-veil]')
  const black = one('[data-blackout]')
  const shutdown = one('[data-shutdown]')
  const line = one('[data-shutdown-line]')
  const signalScreen = one('[data-signal-screen]')
  const white = one('[data-signal-white]')
  const noise = root.querySelector<HTMLCanvasElement>('[data-signal-canvas]')
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let noiseCtx: CanvasRenderingContext2D | null = null
  try { noiseCtx = noise?.getContext('2d') ?? null } catch { /* CSS static fallback */ }
  const noiseImage = noiseCtx?.createImageData(320, 180)
  const deck = createCommentDeck()
  const used = new Set<string>()
  const scenes = all('[data-scene]').map((node, index) => {
    const comments = all('[data-comment]', node)
    comments.forEach((comment, line) => {
      const focus = comment.dataset.focus === 'true'
      const hostile = focus || [0, 3, 5, 9, 12, 14].slice(0, 1 + Math.floor(index * 5 / 7)).includes(line)
      const kind: CommentKind = hostile ? 'hostile' : line % 3 === 0 ? 'question' : line % 2 === 0 ? 'general' : 'positive'
      const entry = deck.take(RANK_IDS[index], kind, used)
      comment.textContent = entry?.text ?? ''
      comment.dataset.hostile = String(entry?.kind === 'hostile')
    })
    return { node, figure: one('[data-figure]', node), info: one('[data-info]', node), number: one('[data-number]', node), angles: one('[data-angles]', node), layers: all('[data-depth]', node), comments, votes: node.querySelector<HTMLElement>('[data-votes]') }
  })
  const handles = ['@onair_24', '@luv_lumen', '@mxx_00', '@film_021', '@solarchive', '@justwatching', '@noa_07', '@0002xx', '@night_log', '@_mango', '@ribbon404', '@stage_clip', '@anon_82', '@bluehour', '@replay_2', '@real_time']
  const comments = all('[data-overload-comment]').map((node, i) => {
    const kind: CommentKind = i < 3 ? 'question' : i < 9 ? (i % 2 ? 'question' : 'general') : i % 8 === 0 ? 'question' : 'hostile'
    // One shared exclusion set prevents repeats across ranking and finale.
    let entry = deck.take(RANK_IDS[(i * 5 + Math.floor(i / 8)) % 8], kind, used)
    if (!entry) for (const id of RANK_IDS) { entry = deck.take(id, kind, used); if (entry) break }
    one('[data-text]', node).textContent = entry?.text ?? ''
    one('[data-user]', node).textContent = handles[i % handles.length]
    node.dataset.hostile = String(entry?.kind === 'hostile')
    // Sparse arrivals, then clusters. The last 44 land in the final 2.4s.
    const at = i < 4 ? [2, 3.05, 3.8, 4.35][i] : i < 12 ? 4.65 + (i - 4) * .27 : i < 32 ? 6.7 + (i - 12) * .092 : 8.5 + Math.floor((i - 32) / 4) * .205
    return { node, at, visible: false }
  })
  function show(node: HTMLElement, opacity: number) {
    node.style.visibility = opacity > 0 ? 'visible' : 'hidden'
    node.style.opacity = String(opacity)
  }
  let frame = 0, stopped = false, currentTime = 0, lastNoise = -1
  let phase: EndingPhase | undefined
  let lastWall = performance.now()
  let commentCue = -1
  let noiseCue = -1
  function drawNoise(progress: number, time: number) {
    const p = clamp(progress)
    signalScreen.style.setProperty('--noise-level', String(Math.min(.96, .24 + p * .88)))
    signalScreen.style.setProperty('--tear', `${Math.round(p * 34)}px`)
    if (!noiseCtx || !noiseImage || reduced) return
    const step = Math.floor(time * 10)
    if (step === lastNoise) return
    lastNoise = step
    let seed = (step + 1) * 16777619 >>> 0
    const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296 }
    const data = noiseImage.data
    for (let y = 0; y < 180; y++) {
      const band = Math.floor(y / 6)
      const dropout = ((band * 13 + step * 3) % 17) < 3 + p * 5
      for (let x = 0; x < 320; x++) {
        const i = (y * 320 + x) * 4
        const value = dropout ? 4 + rnd() * 18 : 8 + rnd() * (45 + p * 90)
        data[i] = value * 1.05; data[i + 1] = value * .96; data[i + 2] = value * .99
        data[i + 3] = dropout ? Math.min(255, 75 + p * 175) : Math.min(255, (35 + p * 195) * (.5 + rnd() * .5))
      }
    }
    noiseCtx.putImageData(noiseImage, 0, 0)
  }
  function render(time: number) {
    currentTime = time
    const rank = time < OVERLOAD_START
    const ended = time >= BLACKOUT_START
    const shutting = time >= SHUTDOWN_START && !ended
    const signal = time >= SIGNAL_START && !shutting && !ended
    const nextPhase: EndingPhase = rank ? 'ranking' : ended ? 'ended' : shutting ? 'shutdown' : signal ? 'signal' : 'overload'
    if (phase !== nextPhase) {
      phase = nextPhase
      root.dataset.endingPhase = phase
      onPhase(phase)
    }
    show(kinetic, rank ? 1 : 0)
    red.style.opacity = String(.88 * clamp(time / OVERLOAD_START))
    const idx = Math.min(scenes.length - 1, Math.floor(time / SCENE_DURATION))
    scenes.forEach((scene, index) => {
      const active = rank && index === idx
      if (scene.node.dataset.active !== String(active)) {
        scene.node.dataset.active = String(active)
        show(scene.node, active ? 1 : 0)
      }
      if (!active) return
      const local = time - index * SCENE_DURATION
      const side = index === 2 || index === 5 ? -1 : 1
      const entrance = reduced ? 1 : smooth(local / .45)
      const travel = reduced ? 0 : clamp(local / SCENE_DURATION)
      // Entrance motion changes position only, never opacity.
      scene.figure.style.transform = `translateX(${-50 + side * 6 * (1 - entrance)}%) scale(${.98 + .045 * travel})`
      scene.figure.style.opacity = '1'
      scene.info.style.transform = `translateX(${-side * 22 * (1 - entrance)}px)`
      scene.info.style.opacity = '1'
      scene.number.style.transform = `translateX(${side * (-5 + travel * 8)}%)`
      scene.angles.style.transform = `translateX(${side * (2 - travel * 4)}%)`
      scene.layers.forEach((layer, depth) => { layer.style.transform = `translateX(${side * (depth + 1) * (travel - .5) * 1.4}%)` })
      scene.comments.forEach((comment, line) => { comment.style.opacity = String(smooth((local + .18 - line * .15) / (reduced ? .1 : .55))) })
      if (scene.votes?.dataset.votes) scene.votes.textContent = votesAt(scene.votes.dataset.votes as CastId, time).toLocaleString('en-US')
    })
    const local = time - OVERLOAD_START
    show(overload, !rank && !ended && !shutting ? 1 : 0)
    if (!rank && !ended && !shutting) {
      cast.style.filter = `grayscale(${smooth((local - 3) / 5)}) brightness(${1 - .5 * smooth((local - 6) / 4)})`
      veil.style.opacity = String(.78 * smooth((local - 5) / 5))
      overload.dataset.broken = String(local >= 8.5)
      comments.forEach((item) => {
        const visible = local >= item.at
        if (visible !== item.visible) { item.visible = visible; item.node.dataset.visible = String(visible) }
      })
      if (local < 6.7) {
        const cue = comments.filter(c => c.at <= local).length - 1
        if (cue > commentCue && cue >= 0) { commentCue = cue; onCue?.('comment') }
      }
    }
    show(signalScreen, signal ? 1 : 0)
    if (signal) {
      const p = clamp((time - SIGNAL_START) / (SHUTDOWN_START - SIGNAL_START))
      drawNoise(p, local)
      white.style.opacity = String(reduced ? .12 * p : .9 * smooth((p - .58) / .42))
      const cue = p < .33 ? 0 : p < .66 ? 1 : 2
      if (cue > noiseCue) { noiseCue = cue; onCue?.('noise') }
    }
    show(shutdown, shutting ? 1 : 0)
    if (shutting) {
      const p = clamp((time - SHUTDOWN_START) / (BLACKOUT_START - SHUTDOWN_START))
      line.style.transform = reduced ? 'scale(0, 0)' : `scale(${1 - smooth((p - .62) / .38)}, ${Math.max(.003, 1 - smooth(p / .48))})`
      line.style.opacity = String(1 - smooth((p - .88) / .12))
    }
    show(black, ended ? 1 : 0)
  }
  function tick(now: number) {
    if (stopped) return
    const elapsed = currentTime < SHUTDOWN_START ? musicTime?.() : null
    const fallback = currentTime + Math.max(0, now - lastWall) / 1000
    lastWall = now
    render(Math.min(END_TIME, Math.max(currentTime, elapsed ?? fallback)))
    if (currentTime < END_TIME) frame = requestAnimationFrame(tick)
    else onDone?.()
  }
  render(0)
  root.dataset.ready = 'true'
  frame = requestAnimationFrame(tick)
  return { time: () => currentTime, kill: () => { stopped = true; cancelAnimationFrame(frame) } }
}
