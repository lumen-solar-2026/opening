'use client'

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Scene } from './scene'
import { Viewfinder } from './viewfinder'
import dynamic from 'next/dynamic'
import { PairControls } from './pair-controls'
import { ACTIVE_AUDIO_SLOTS, DEFAULT_AUDIO_SETTINGS, StageAudio, type AudioSettings } from '@/components/stage-entry/audio-engine'
import { AudioSettingsControl } from '@/components/stage-entry/audio-settings'
import { ArtistArchive } from '@/components/artist-archive/artist-archive'
import { RankingCinematic } from '@/components/artist-archive/ranking-cinematic'

const StageEntry = dynamic(() => import('@/components/stage-entry/stage-entry').then((m) => m.StageEntry), { ssr: false })
import { CAST, TITLE_PAIRS, castAsset, type CastId } from './cast'
import type { Phase } from './comments'

type Entry = 'idle' | 'shutter' | 'split' | 'connected' | 'closing' | 'archive' | 'ranking'

const SHUTTER_MS = 320
const SPLIT_MS = 1050
const CLOSE_MS = 850
const READY_TIMEOUT_MS = 9000
const PAIR_MS = 14_000
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'

function subscribeToMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

function getReducedMotion() {
  return window.matchMedia(REDUCED_MOTION).matches
}

function noReducedMotionPreference() {
  return false
}

function wrapPair(index: number) {
  return (index + TITLE_PAIRS.length) % TITLE_PAIRS.length
}

function phaseFor(elapsed: number): Phase {
  if (elapsed < 3) return 0
  if (elapsed < 7) return 1
  return 2
}

export function TitleScreen() {
  const stageRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<HTMLDivElement>(null)
  const copyRef = useRef<HTMLDivElement>(null)
  const timers = useRef<number[]>([])
  const warmedImages = useRef(new Set<string>())

  const [pairIndex, setPairIndex] = useState(0)
  const [manualPair, setManualPair] = useState('')
  const [playbackOverride, setPlaybackOverride] = useState<boolean | null>(null)
  const [hovered, setHovered] = useState<CastId | null>(null)
  const [locked, setLocked] = useState<CastId | null>(null)
  const [lastFocus, setLastFocus] = useState<CastId>('jun')
  const [elapsed, setElapsed] = useState(0)
  const [entry, setEntry] = useState<Entry>('idle')
  const entryRef = useRef<Entry>('idle')
  entryRef.current = entry

  const prefersReducedMotion = useSyncExternalStore(subscribeToMotion, getReducedMotion, noReducedMotionPreference)
  const playing = playbackOverride ?? !prefersReducedMotion
  const pair = TITLE_PAIRS[pairIndex]
  const focus = hovered ?? locked
  const phase = focus ? phaseFor(elapsed) : null

  const selectPair = useCallback((index: number) => {
    if (entryRef.current !== 'idle') return
    setHovered(null)
    setLocked(null)
    setElapsed(0)
    setLastFocus(TITLE_PAIRS[index][0])
    setPairIndex(index)
  }, [])

  const stepPair = useCallback((direction: -1 | 1) => {
    if (entryRef.current !== 'idle') return
    const index = wrapPair(pairIndex + direction)
    selectPair(index)
    setManualPair(TITLE_PAIRS[index].map((id) => CAST[id].name).join(' / '))
  }, [pairIndex, selectPair])

  useEffect(() => {
    if (entry !== 'idle' || !playing) return
    let timer: number | undefined
    function schedule() {
      window.clearTimeout(timer)
      if (!document.hidden) {
        timer = window.setTimeout(() => {
          setManualPair('')
          selectPair(wrapPair(pairIndex + 1))
        }, PAIR_MS)
      }
    }
    schedule()
    document.addEventListener('visibilitychange', schedule)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', schedule)
    }
  }, [entry, pairIndex, playing, selectPair])

  useEffect(() => {
    for (const direction of [1, -1]) {
      for (const id of TITLE_PAIRS[wrapPair(pairIndex + direction)]) {
        for (const kind of ['standing', 'sns'] as const) {
          const src = castAsset(id, kind)
          if (warmedImages.current.has(src)) continue
          warmedImages.current.add(src)
          const image = new window.Image()
          image.fetchPriority = 'low'
          image.src = src
          void image.decode().catch(() => warmedImages.current.delete(src))
        }
      }
    }
  }, [pairIndex])

  useEffect(() => {
    setElapsed(0)
    if (!focus) return
    setLastFocus(focus)
    const start = performance.now()
    const id = window.setInterval(() => {
      if (entryRef.current === 'idle') setElapsed((performance.now() - start) / 1000)
    }, 200)
    return () => window.clearInterval(id)
  }, [focus])

  const [stageReady, setStageReady] = useState(false)
  const [shutterDone, setShutterDone] = useState(false)
  const [audio, setAudio] = useState<StageAudio | null>(null)
  const [settings, setSettings] = useState<AudioSettings>(DEFAULT_AUDIO_SETTINGS)
  const settingsRef = useRef(settings)
  const audioRef = useRef<StageAudio | null>(null)
  audioRef.current = audio
  const changeSettings = useCallback((next: AudioSettings) => {
    settingsRef.current = next
    setSettings(next)
    audioRef.current?.setSettings(next)
    try { localStorage.setItem('ls-audio-settings-v1', JSON.stringify(next)) } catch {}
  }, [])
  useEffect(() => {
    try {
      const raw = localStorage.getItem('ls-audio-settings-v1')
      if (!raw) return
      const saved = JSON.parse(raw)
      const clamp = (x: unknown, fallback: number) => typeof x === 'number' && Number.isFinite(x) ? Math.min(1, Math.max(0, x)) : fallback
      changeSettings({ master: clamp(saved.master, DEFAULT_AUDIO_SETTINGS.master), music: clamp(saved.music, DEFAULT_AUDIO_SETTINGS.music), effects: clamp(saved.effects, DEFAULT_AUDIO_SETTINGS.effects), muted: saved.muted === true })
    } catch {}
  }, [changeSettings])
  const markStageReady = useCallback(() => setStageReady(true), [])

  const connect = useCallback(() => {
    if (entryRef.current !== 'idle') return
    // Unlock during the real Connect gesture, not after the animated transition.
    // Audio failure must never prevent entering the stage.
    try {
      const stageAudio = new StageAudio()
      stageAudio.setSettings(settingsRef.current)
      stageAudio.unlock()
      setAudio(stageAudio)
      // Only preload files actually present in this export. Synth cues need no MP3.
      void stageAudio.preload(ACTIVE_AUDIO_SLOTS)
    } catch { setAudio(null) }
    setStageReady(false)
    setShutterDone(false)
    setEntry('shutter')
    timers.current.push(
      window.setTimeout(() => setShutterDone(true), SHUTTER_MS),
      window.setTimeout(() => setStageReady(true), READY_TIMEOUT_MS),
    )
  }, [])

  // Hold the frozen title frame until the 3D venue has compiled, then split.
  useEffect(() => {
    if (entry !== 'shutter' || !shutterDone || !stageReady) return
    setEntry('split')
    const id = window.setTimeout(() => setEntry('connected'), SPLIT_MS)
    timers.current.push(id)
  }, [entry, shutterDone, stageReady])

  const close = useCallback(() => {
    if (entryRef.current === 'closing' || entryRef.current === 'idle') return
    setEntry('closing')
    setAudio((cur) => {
      cur?.dispose(0.6)
      return null
    })
    timers.current.push(window.setTimeout(() => setEntry('idle'), CLOSE_MS))
  }, [])

  useEffect(() => {
    const pending = timers.current
    return () => pending.forEach((t) => window.clearTimeout(t))
  }, [])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (entryRef.current === 'connected' || entryRef.current === 'split') close()
        else setLocked(null)
      }
      if ((e.target as Element | null)?.closest?.('.game-audio-settings') || entryRef.current !== 'idle' || e.defaultPrevented || e.isComposing || e.keyCode === 229) return
      if (e.key === 'Enter' && document.activeElement === document.body) connect()
      if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
        e.preventDefault()
        if (!e.repeat) stepPair(e.key === 'ArrowLeft' ? -1 : 1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [close, connect, stepPair])

  // The split copy starts from the frozen frame: match its ribbon offsets to the paused original.
  useLayoutEffect(() => {
    if (entry !== 'shutter') return
    const src = sceneRef.current?.querySelectorAll<HTMLElement>('[data-marquee]')
    const dst = copyRef.current?.querySelectorAll<HTMLElement>('[data-marquee]')
    src?.forEach((el, i) => {
      const target = dst?.[i]
      if (target) target.style.transform = getComputedStyle(el).transform
    })
  }, [entry])

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const el = stageRef.current
    if (!el || !playing || prefersReducedMotion || e.pointerType !== 'mouse' || entryRef.current !== 'idle') return
    const rect = el.getBoundingClientRect()
    const x = (e.clientX - rect.left) / rect.width - 0.5
    const y = (e.clientY - rect.top) / rect.height - 0.5
    el.style.setProperty('--mx', (x * 0.55).toFixed(3))
    el.style.setProperty('--my', (y * 0.55).toFixed(3))
  }

  function resetParallax() {
    if (entryRef.current !== 'idle') return
    stageRef.current?.style.removeProperty('--mx')
    stageRef.current?.style.removeProperty('--my')
  }

  function handleStageClick(e: React.MouseEvent<HTMLDivElement>) {
    if (entry === 'idle' && !(e.target as Element).closest('button')) setLocked(null)
  }

  const toggle = useCallback((who: CastId) => setLocked((cur) => (cur === who ? null : who)), [])

  const sceneProps = {
    pair,
    focus,
    locked,
    phase,
    elapsed,
    lastFocus,
    onHover: setHovered,
    onToggle: toggle,
    onConnect: connect,
  }


  useEffect(() => {
    if (entry === 'archive') audio?.startMenuMusic()
  }, [entry, audio])

  const content = entry === 'archive' ? <ArtistArchive onStageStart={() => {
    try {
      const endingAudio = audio ?? new StageAudio()
      endingAudio.setSettings(settingsRef.current)
      endingAudio.unlock()
      setAudio(endingAudio)
      return endingAudio.preload(ACTIVE_AUDIO_SLOTS).then(() => endingAudio.waitForMenuBar())
    } catch { return Promise.resolve() }
  }} onStageReady={() => setEntry('ranking')} />
  : entry === 'ranking' ? <RankingCinematic audio={audio} /> : (
    <main className="stage-wrap">
      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- Escape clears focus via the window listener */}
      <div
        ref={stageRef}
        className="stage"
        data-focus-tone={focus ? CAST[focus].tone : undefined}
        data-phase={phase ?? undefined}
        data-entry={entry}
        data-playing={playing}
        onPointerMove={handlePointerMove}
        onPointerLeave={resetParallax}
        onClick={handleStageClick}
      >
        <h1 className="sr-only">LUMEN &amp; SOLAR — 모두가 보고 있다</h1>

        {entry !== 'idle' && (
          <StageEntry
            active={entry === 'split' || entry === 'connected'}
            audio={audio}
            reducedMotion={prefersReducedMotion}
            onReady={markStageReady}
            onExit={close}
            onComplete={() => { audio?.resetLayers(); setEntry('archive') }}
          />
        )}

        <div ref={sceneRef} className="scene-panel panel-a">
          <Scene {...sceneProps} />
          <span className="panel-edge panel-edge-a" aria-hidden="true" />
        </div>
        {entry !== 'idle' && (
          <div ref={copyRef} className="scene-panel panel-b scene-copy" aria-hidden="true" inert>
            <Scene {...sceneProps} />
            <span className="panel-edge panel-edge-b" />
          </div>
        )}

        <Viewfinder playing={playing} />
        {entry === 'idle' && (
          <>
            <PairControls playing={playing} onStep={stepPair} onToggle={() => setPlaybackOverride(!playing)} />
            <span className="sr-only" role="status">{manualPair}</span>
          </>
        )}
        <div className="scanlines face-safe absolute inset-0 z-40" aria-hidden="true" />
        <div className="scanlines-glitch face-safe absolute inset-0 z-40" aria-hidden="true" />
        <div className="distort-band" style={{ top: '38%', height: '2.2%' }} aria-hidden="true" />
        <div className="distort-band" style={{ top: '71%', height: '1.1%', animationDelay: '-0.1s' }} aria-hidden="true" />
        <div className="grain absolute inset-0 z-40" aria-hidden="true" />

        <div
          className="shutter pointer-events-none absolute inset-0 z-[45]"
          data-mode={entry === 'shutter' ? 'enter' : entry === 'idle' ? 'idle' : 'off'}
          aria-hidden="true"
        >
          <span className="shutter-bar shutter-top" />
          <span className="shutter-bar shutter-bot" />
          <span className="shutter-flash" />
        </div>
      </div>
    </main>
  )
  return <>{content}<AudioSettingsControl value={settings} onChange={changeSettings} /></>
}
