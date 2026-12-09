import type { CastId } from '@/components/title/cast'
import { createCommentDeck } from './comment-deck'
import { RANK_IDS, votesAt } from './ending-data'
import type { CommentKind } from './live-comments-data'

export const SCENE_DURATION = 4
export const NOTICE_START = RANK_IDS.length * SCENE_DURATION
export const BACKSTAGE_START = NOTICE_START + 6
// 120 BPM playback: 2 seconds per 4/4 bar. Reveal on bar 24.
export const FINALE_START = BACKSTAGE_START + 8
const SIGNAL_DURATION = 4.4

type EndingPhase = 'ranking' | 'notice' | 'backstage' | 'vote' | 'signal' | 'ended'
const clamp = (n: number) => Math.max(0, Math.min(1, n))
const smooth = (n: number) => { const t = clamp(n); return t * t * (3 - 2 * t) }

/** A single clock and explicit scene visibility. Never hide an outgoing scene before
 * its replacement is available. The first silhouette is visible at t=0. */
export function buildEndingTimeline(root: HTMLElement, onVoteState: (state: 'open' | 'signal' | 'closed') => void, onPhase: (phase: EndingPhase) => void, onDone?: () => void, musicTime?: () => number | null) {
  const all = (selector: string, scope: ParentNode = root) => Array.from(scope.querySelectorAll<HTMLElement>(selector))
  const one = (selector: string, scope: ParentNode = root) => scope.querySelector<HTMLElement>(selector)!
  const kinetic = one('[data-kinetic]')
  const red = one('[data-red]')
  const backstage = one('[data-es]')
  const notice = one('[data-notice]')
  const replies = all('[data-reply]')
  const image = one('[data-es-img]')
  const finale = one('[data-ef]')
  const black = one('[data-blackout]')
  const signalScreen = one('[data-signal-screen]')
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
  function show(node: HTMLElement, opacity: number) {
    node.style.visibility = opacity > 0 ? 'visible' : 'hidden'
    node.style.opacity = String(opacity)
  }
  let frame = 0, stopped = false, currentTime = 0, lastNoise = -1
  let phase: EndingPhase | undefined
  let signalStarted: number | undefined
  let voteState: 'open' | 'signal' | 'closed' = 'closed'
  const started = performance.now()
  const useMusicClock = musicTime?.() != null
  let lastWall = started
  function vote(next: typeof voteState) { if (next !== voteState) { voteState = next; onVoteState(next) } }
  function drawNoise(progress: number, time: number) {
    const p = clamp(progress)
    signalScreen.style.setProperty('--noise-level', String(Math.min(.96, .24 + p * .88)))
    signalScreen.style.setProperty('--shutter', `${p > .78 ? smooth((p - .78) / .2) * 50 : 0}%`)
    signalScreen.style.setProperty('--tear', `${Math.round(p * 34)}px`)
    signalScreen.dataset.phase = p < .32 ? 'unstable' : p < .78 ? 'lost' : 'shutdown'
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
  function render(time: number, signalTime?: number) {
    currentTime = time
    const rank = time < NOTICE_START
    const noticePhase = time >= NOTICE_START && time < BACKSTAGE_START
    const backstagePhase = time >= BACKSTAGE_START && time < FINALE_START
    const ended = signalTime !== undefined && signalTime >= SIGNAL_DURATION
    const finalPhase = time >= FINALE_START && !ended
    const damaged = signalTime !== undefined && !ended
    const nextPhase = rank ? 'ranking' : noticePhase ? 'notice' : backstagePhase ? 'backstage' : damaged ? 'signal' : finalPhase ? 'vote' : 'ended'
    if (phase !== nextPhase) {
      phase = nextPhase
      root.dataset.endingPhase = phase
      onPhase(phase)
    }
    show(kinetic, rank ? 1 : 0)
    red.style.opacity = String(.88 * clamp(time / NOTICE_START))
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
    const backLocal = time - BACKSTAGE_START
    // Keep the SAME image visible behind the vote, without a second venue or crossfade.
    show(backstage, !rank && !ended ? 1 : 0)
    show(notice, noticePhase ? 1 : 0)
    replies.forEach((reply, i) => { const r = smooth((time - NOTICE_START - .9 - i * .65) / .3); reply.style.opacity = String(r); reply.style.transform = `translateY(${(1 - r) * 8}px)` })
    const approach = reduced ? 0 : smooth(backLocal / (FINALE_START - BACKSTAGE_START))
    show(image, (backstagePhase || finalPhase) ? (reduced ? 1 : smooth(backLocal / .24)) : 0)
    // Zoom toward the lit stage, not toward the backstage figure. Keep the end framing fixed during voting.
    image.style.transform = `scale(${1 + .68 * approach})`
    show(finale, finalPhase ? 1 : 0)
    vote(damaged ? 'signal' : finalPhase ? 'open' : 'closed')
    show(signalScreen, damaged ? 1 : 0)
    if (damaged) drawNoise(signalTime / SIGNAL_DURATION, signalTime)
    show(black, ended ? 1 : 0)
  }
  function tick(now: number) {
    if (stopped) return
    if (signalStarted === undefined) {
      const elapsed = useMusicClock ? musicTime?.() : null
      const fallback = currentTime + Math.max(0, now - lastWall) / 1000
      lastWall = now
      render(Math.min(FINALE_START, Math.max(currentTime, elapsed ?? fallback)))
      if (currentTime < FINALE_START) frame = requestAnimationFrame(tick)
      return
    }

    const signalTime = Math.max(0, (now - signalStarted) / 1000)
    render(FINALE_START, signalTime)
    if (signalTime < SIGNAL_DURATION) frame = requestAnimationFrame(tick)
    else onDone?.()
  }
  // Synchronous initial commit; no image/font promise can leave the scene blank.
  render(0)
  root.dataset.ready = 'true'
  frame = requestAnimationFrame(tick)
  return {
    time: () => currentTime,
    signal: () => {
      if (stopped || voteState !== 'open' || signalStarted !== undefined) return
      signalStarted = performance.now()
      render(FINALE_START, 0)
      frame = requestAnimationFrame(tick)
    },
    kill: () => { stopped = true; cancelAnimationFrame(frame) },
  }
}
