'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ArrowLeft, Pause, Play, RotateCcw, SkipForward } from 'lucide-react'
import type { StageAudio } from './audio-engine'
import { VenueScene } from './venue-scene'
import { EndingVenue, type VenueControls } from '@/components/artist-archive/ending-venue'
import { VoteTitle, VOTE_LABEL } from './vote-title'
import { STAIR_END, STAIR_START, createRig, type Quality, type Rig } from './rig'
import { DOLLY, dollyEase, timeAtZ } from './dolly'
import { COMMENT_HOLD, COMMENT_IN, COMMENT_OUT, CommentLayer, STAGE_COMMENTS } from './comment-layer'

export type StageEntryProps = {
  /** Start playing once the title's split transition begins. */
  active: boolean
  audio: StageAudio | null
  reducedMotion: boolean
  onReady: () => void
  onExit: () => void
  /** Fires once the vote typography has landed; hook ARTIST ARCHIVE here later. */
  onComplete?: () => void
  devControls?: boolean
}

/** 0-2 title split, 2-11 backstage, 11-16 stairs, 16-18 hold, 18-20 left, 20-23 right, 23-24 center, 24-27 vote. */
const T = {
  split: 2,
  stairs: 11,
  stage: DOLLY.end,
  left: 18,
  right: 20,
  center: 23,
  vote: 24,
  end: 27.6,
}

function detectQuality(): Quality {
  const coarse = window.matchMedia('(pointer: coarse)').matches
  const small = Math.min(window.innerWidth, window.innerHeight) < 600
  const cores = navigator.hardwareConcurrency ?? 8
  return coarse || small || cores <= 4 ? 'low' : 'high'
}

const DEFAULT_DEV = process.env.NODE_ENV === 'development' && process.env.NEXT_PUBLIC_STAGE_DEV_CONTROLS === 'true'

export function StageEntry({ active, audio, reducedMotion, onReady, onExit, onComplete, devControls = DEFAULT_DEV }: StageEntryProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const canvasWrapRef = useRef<HTMLDivElement>(null)
  const voteRef = useRef<HTMLDivElement>(null)
  const skipRef = useRef<HTMLButtonElement>(null)
  const tlRef = useRef<gsap.core.Timeline | null>(null)
  const rigRef = useRef<Rig>(createRig(reducedMotion))
  const completeRef = useRef(onComplete)
  completeRef.current = onComplete

  const [lost, setLost] = useState(false)
  const [quality] = useState<Quality>(detectQuality)
  const [paused, setPaused] = useState(false)
  const [done, setDone] = useState(false)
  const [run, setRun] = useState(0)

  const fallback = lost
  const fallbackVenue = useRef<VenueControls>({ active: true, energy: 0.85 })
  const handleLost = useCallback(() => setLost(true), [])

  useEffect(() => {
    if (fallback) onReady()
  }, [fallback, onReady])

  const finish = useCallback(() => {
    setDone(true)
    completeRef.current?.()
  }, [])

  const settleAudio = useCallback(() => {
    if (!audio) return
    audio.setLoop('crowd', 1, 1)
    audio.setLoop('ambience', 0.25, 1)
    audio.setLoop('footsteps', 0)
    audio.setLoop('stairs', 0)
    audio.setCrowd(fallback ? 0.5 : 0.72, 1, rigRef.current.yaw * 0.6)
  }, [audio, fallback])

  useEffect(() => {
    if (!active) return
    const rig = rigRef.current
    const root = rootRef.current
    const vote = voteRef.current
    if (!root || !vote) return

    const sound = { level: 0.08, open: 0 }
    const pick = (s: string) => vote.querySelectorAll<HTMLElement>(s)

    const ctx = gsap.context(() => {
      gsap.set(pick('[data-char]'), { yPercent: 115, rotate: 8, opacity: 0 })
      gsap.set(pick('[data-panel="lumen"]'), { clipPath: 'polygon(0% 0%, 0% 0%, 0% 100%, 0% 100%)' })
      gsap.set(pick('[data-panel="solar"]'), { clipPath: 'polygon(100% 0%, 100% 0%, 100% 100%, 100% 100%)' })
      gsap.set(pick('[data-rule]'), { scaleX: 0 })
      gsap.set(pick('[data-kicker]'), { opacity: 0, x: -24 })
      gsap.set(pick('[data-echo]'), { opacity: 0, xPercent: 18 })

      const tl = gsap.timeline({
        paused: true,
        onUpdate: () => {
          const wrap = canvasWrapRef.current
          if (wrap) wrap.style.filter = rig.blur > 0.01 ? `blur(${(rig.blur * 9).toFixed(2)}px) brightness(${(1 - rig.blur * 0.35).toFixed(3)})` : ''
          audio?.setCrowd(sound.level, sound.open, rig.yaw * 0.6)
        },
        onComplete: finish,
      })
      const voteAt = fallback ? 0.4 : T.vote

      if (!fallback) {
        rig.onStep = () => audio?.rumble(0.12)

        const stairsOn = timeAtZ(STAIR_START)
        const stairsOff = timeAtZ(STAIR_END + 0.4)
        const revealAt = timeAtZ(STAIR_END + 2.6)

        // 0–2s  TITLE SPLIT — focus pull while the title panels part, camera barely drifts
        tl.call(() => audio?.whoosh(0.32, 1.1), [], 0)
        tl.to(rig, { blur: 0, duration: 1.8, ease: 'power2.out' }, 0)
        tl.to(rig, { z: DOLLY.z0, duration: T.split, ease: 'sine.out' }, 0)
        tl.call(() => {
          audio?.setLoop('ambience', 0.55, 1.5)
          audio?.setLoop('crowd', 1, 2)
        }, [], 0.2)

        // 2–16s  ONE CONTINUOUS DOLLY — accelerates from rest, eases for the stairs, settles on stage
        tl.to(rig, { z: DOLLY.z1, duration: DOLLY.end - DOLLY.start, ease: dollyEase }, DOLLY.start)
        tl.to(rig, { walk: 1, duration: 2.4, ease: 'sine.inOut' }, DOLLY.start)
        tl.to(rig, { walk: 0, duration: 1.8, ease: 'sine.inOut' }, DOLLY.end - 1.8)

        // gentle heading drift while walking backstage
        tl.to(rig, { yaw: 0.035, duration: 3.4, ease: 'sine.inOut' }, 2.6)
        tl.to(rig, { yaw: -0.03, duration: 3.6, ease: 'sine.inOut' }, 6)
        tl.to(rig, { yaw: 0, pitch: 0.06, duration: 2.6, ease: 'sine.inOut' }, 9.6)

        tl.to(sound, { level: 0.22, open: 0.16, duration: T.stairs - DOLLY.start, ease: 'sine.in' }, DOLLY.start)
        tl.call(() => audio?.setLoop('footsteps', 0.85, 1.2), [], DOLLY.start + 0.2)
        tl.call(() => audio?.setLoop('footsteps', 0, 0.8), [], stairsOn - 0.1)

        // 11–16s  ASCENT — light leaks in under the stage, the crowd swells
        tl.call(() => audio?.setLoop('stairs', 0.9, 0.6), [], stairsOn)
        tl.to(rig, { light: 0.4, duration: T.stage - T.stairs - 1, ease: 'sine.in' }, T.stairs)
        tl.to(sound, { level: 0.5, open: 0.5, duration: T.stage - T.stairs, ease: 'sine.in' }, T.stairs)
        tl.call(() => audio?.whoosh(0.26, 1.6), [], revealAt - 0.2)
        tl.to(rig, { reveal: 1, duration: 2.2, ease: 'sine.inOut' }, revealAt)
        tl.call(() => audio?.setLoop('stairs', 0, 0.6), [], stairsOff)
        tl.to(rig, { fov: 60, duration: 3, ease: 'sine.inOut' }, T.stage - 2.4)

        // 16–18s  ARRIVE — the camera is still; the venue lights up and the eye lifts to the rig
        tl.to(rig, { light: 1, duration: 1.4, ease: 'sine.out' }, T.stage - 0.4)
        tl.to(sound, { level: 1, open: 1, duration: 0.8, ease: 'sine.out' }, T.stage - 0.2)
        tl.to(sound, { level: 0.74, duration: 2.2, ease: 'sine.inOut' }, T.stage + 1)
        tl.to(rig, { pitch: 0.15, duration: T.left - T.stage, ease: 'sine.inOut' }, T.stage)

        // 18–24s  LOOK LEFT / RIGHT / CENTER — same position, only the heading changes
        tl.to(rig, { yaw: 0.8, pitch: 0.09, duration: T.right - T.left, ease: 'sine.inOut' }, T.left)
        tl.to(rig, { yaw: -0.8, pitch: 0.07, duration: T.center - T.right, ease: 'sine.inOut' }, T.right)
        tl.to(rig, { yaw: 0, pitch: 0.03, duration: T.vote - T.center, ease: 'sine.inOut' }, T.center)

        for (const [at, level] of [[18.5, 0.3], [19.6, 0.24], [20.9, 0.28], [22.0, 0.22], [22.7, 0.2], [23.4, 0.18]] as const) {
          tl.call(() => audio?.shutter(level), [], at)
        }

        // Live chat — drifts along the frame edges on its own path, independent of the dolly
        STAGE_COMMENTS.forEach((c, i) => {
          const el = root.querySelector<HTMLElement>(`[data-comment="${i}"]`)
          if (!el) return
          const dir = c.side === 'l' ? 1 : -1
          const travel = (c.depth === 'near' ? 56 : 34) * dir
          const life = COMMENT_IN + COMMENT_HOLD + COMMENT_OUT
          gsap.set(el, { x: -travel * 0.35, y: 18, opacity: 0 })
          tl.to(el, { opacity: 1, y: 0, duration: COMMENT_IN, ease: 'power2.out' }, c.at)
          tl.to(el, { x: travel, duration: life, ease: 'sine.inOut' }, c.at)
          tl.to(el, { opacity: 0, y: -10, duration: COMMENT_OUT, ease: 'power1.in' }, c.at + COMMENT_IN + COMMENT_HOLD)
        })
      }

      // VOTE FOR YOUR IDOL!
      tl.to(pick('[data-kicker]'), { opacity: 1, x: 0, duration: 0.5, ease: 'power3.out' }, voteAt)
      tl.call(() => audio?.impact(0.33), [], voteAt + 0.1)
      tl.to(pick('[data-panel="lumen"]'), { clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)', duration: 0.6, ease: 'expo.out' }, voteAt + 0.1)
      tl.to(pick('[data-panel="solar"]'), { clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)', duration: 0.6, ease: 'expo.out' }, voteAt + 0.32)
      tl.to(pick('[data-rule]'), { scaleX: 1, duration: 0.7, ease: 'expo.out' }, voteAt + 0.28)
      tl.to(pick('[data-main] [data-char]'), { yPercent: 0, rotate: 0, opacity: 1, duration: 0.55, ease: 'back.out(1.6)', stagger: 0.04 }, voteAt + 0.3)
      tl.call(() => audio?.impact(0.40), [], voteAt + 0.75)
      tl.to(pick('[data-sub] [data-char]'), { yPercent: 0, rotate: 0, opacity: 1, duration: 0.42, ease: 'power4.out', stagger: 0.025 }, voteAt + 1.15)
      tl.to(pick('[data-echo]'), { opacity: 1, xPercent: 0, duration: 1.6, ease: 'power3.out' }, voteAt + 0.9)
      tl.call(() => audio?.impact(0.48), [], voteAt + 1.55)
      tl.call(settleAudio, [], voteAt + 2.2)
      tl.to({}, { duration: 0.01 }, fallback ? voteAt + 3.6 : T.end)

      tlRef.current = tl
      if (reducedMotion && !fallback) {
        tl.seek(T.vote - 0.6, true)
        audio?.setLoop('crowd', 1, 1)
        audio?.setLoop('ambience', 0.3, 1)
      }
      tl.play()
    }, root)

    skipRef.current?.focus({ preventScroll: true })

    return () => {
      ctx.revert()
      tlRef.current = null
      rig.onStep = undefined
    }
  }, [active, audio, fallback, finish, reducedMotion, run, settleAudio])

  useEffect(() => {
    const root = rootRef.current
    if (!root || !active) return
    const rig = rigRef.current
    const depthLayers = () => voteRef.current?.querySelectorAll<HTMLElement>('[data-depth]') ?? []
    function move(e: PointerEvent) {
      const rect = root!.getBoundingClientRect()
      rig.pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 2
      rig.pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 2
      if (reducedMotion) return
      depthLayers().forEach((el) => {
        const k = el.dataset.depth === 'back' ? -10 : el.dataset.depth === 'mid' ? 6 : 14
        el.style.translate = `${(rig.pointerX * k).toFixed(1)}px ${(rig.pointerY * k * 0.5).toFixed(1)}px`
      })
    }
    function release(e: PointerEvent) {
      if (e.pointerType === 'mouse') return
      rig.pointerX = 0
      rig.pointerY = 0
    }
    root.addEventListener('pointermove', move)
    root.addEventListener('pointerdown', move)
    root.addEventListener('pointerup', release)
    root.addEventListener('pointercancel', release)
    return () => {
      root.removeEventListener('pointermove', move)
      root.removeEventListener('pointerdown', move)
      root.removeEventListener('pointerup', release)
      root.removeEventListener('pointercancel', release)
    }
  }, [active, reducedMotion])

  const skip = useCallback(() => {
    const tl = tlRef.current
    if (!tl || done) return
    tl.progress(1, true)
    rigRef.current.paused = false
    setPaused(false)
    audio?.resume()
    settleAudio()
    finish()
  }, [audio, done, finish, settleAudio])

  const replay = useCallback(() => {
    audio?.resetLayers()
    audio?.resume()
    const rig = rigRef.current
    Object.assign(rig, createRig(reducedMotion), { pointerX: rig.pointerX, pointerY: rig.pointerY })
    setDone(false)
    setPaused(false)
    setRun((r) => r + 1)
  }, [audio, reducedMotion])

  const togglePause = useCallback(() => {
    const tl = tlRef.current
    if (!tl) return
    const next = !paused
    rigRef.current.paused = next
    if (next) {
      tl.pause()
      audio?.suspend()
    } else {
      tl.resume()
      audio?.resume()
    }
    setPaused(next)
  }, [audio, paused])

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-modal={active}
      aria-label="무대 입장"
      className="stage-entry absolute inset-0 z-[5] overflow-hidden"
      data-done={done}
      data-fallback={fallback}
    >
      {fallback ? (
        <div className="stage-fallback absolute inset-0" aria-hidden="true"><EndingVenue controls={fallbackVenue.current} /></div>
      ) : (
        <div ref={canvasWrapRef} className="absolute inset-0" style={{ filter: 'blur(9px) brightness(0.65)' }}>
          <VenueScene rig={rigRef.current} quality={quality} onReady={onReady} onLost={handleLost} />
        </div>
      )}

      <div className="stage-vignette pointer-events-none absolute inset-0 z-10" aria-hidden="true" />

      {!fallback && <CommentLayer />}

      <div ref={voteRef}>
        <VoteTitle />
      </div>
      <p className="sr-only" aria-live="polite">
        {done ? VOTE_LABEL : ''}
      </p>
      {fallback && (
        <p className="stage-fallback-note absolute z-30 font-sans text-bone">3D 무대를 표시할 수 없는 환경이라 간단한 화면으로 대체했습니다.</p>
      )}

      <div className="stage-hud absolute z-30 flex items-center font-sans text-bone">

        {!done && (
          <button ref={skipRef} type="button" className="stage-btn stage-btn-text" onClick={skip}>
            <SkipForward aria-hidden="true" />
            <span className="font-display tracking-widest">SKIP</span>
          </button>
        )}
        {devControls && (
          <span className="stage-dev flex items-center" role="group" aria-label="개발용 컨트롤">
            <span className="stage-dev-tag font-display tracking-widest" aria-hidden="true">
              DEV
            </span>
            <button type="button" className="stage-btn" onClick={replay} aria-label="무대 입장 다시 보기">
              <RotateCcw aria-hidden="true" />
            </button>
            <button type="button" className="stage-btn" onClick={togglePause} disabled={done} aria-label={paused ? '재생' : '일시정지'}>
              {paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
            </button>
            <button type="button" className="stage-btn" onClick={onExit} aria-label="타이틀 화면으로 돌아가기">
              <ArrowLeft aria-hidden="true" />
            </button>
          </span>
        )}
      </div>
    </div>
  )
}
