'use client'

import { publicAsset } from '@/lib/public-asset'

/**
 * Stage-entry sound system.
 *
 * Synth cues (shutter, whoosh, impact, floor rumble) are generated with Web Audio.
 * Crowd, ambience and footsteps come only from replaceable files in /public/audio;
 * a missing or broken file silently drops that layer instead of faking it.
 */

export const AUDIO_SLOTS = {
  crowd: publicAsset('/audio/crowd-cheer.mp3'),
  ambience: publicAsset('/audio/backstage-ambience.mp3'),
  footsteps: publicAsset('/audio/footsteps.mp3'),
  stairs: publicAsset('/audio/footsteps.mp3'),
  shutter: publicAsset('/audio/camera-shutter.mp3'),
  whoosh: publicAsset('/audio/transition-whoosh.mp3'),
  impact: publicAsset('/audio/impact.mp3'),
  endingMusic: publicAsset('/audio/survival-stage.mp3'),
  rankingEdit: publicAsset('/audio/survival-stage-ranking-edit.mp3'),
} as const

type Slot = keyof typeof AUDIO_SLOTS
type LoopSlot = 'crowd' | 'ambience' | 'footsteps' | 'stairs' | 'endingMusic'

type Loop = { source: AudioBufferSourceNode; gain: GainNode }

// Measured beat-grid candidates for Survival Stage (approximately 119 BPM).
export const ENDING_MUSIC_ENABLED = true
export const MENU_START = 6.32
export const MAIN_START = 22.44
export const MUSIC_RATE = (MAIN_START - MENU_START) / 16
export const ACTIVE_AUDIO_SLOTS = ['endingMusic', 'rankingEdit', 'crowd', 'footsteps', 'stairs'] as const
const MAX_VOLUME = 0.9
export const DEFAULT_AUDIO_SETTINGS = { master: 0.65, music: 0.85, effects: 0.45, muted: false }
export type AudioSettings = typeof DEFAULT_AUDIO_SETTINGS

export class StageAudio {
  readonly ctx: AudioContext | null
  private master: GainNode | null = null
  private musicBus: GainNode | null = null
  private effectsBus: GainNode | null = null
  private crowdFilter: BiquadFilterNode | null = null
  private crowdPan: StereoPannerNode | null = null
  private crowdBus: GainNode | null = null
  private buffers = new Map<Slot, AudioBuffer | null>()
  private loading: Promise<void> | null = null
  private loops = new Map<LoopSlot, Loop>()
  private desired = new Map<LoopSlot, number>()
  private noise: AudioBuffer | null = null
  private volume = DEFAULT_AUDIO_SETTINGS.master
  private muted = false
  private disposed = false
  private explicitlyPaused = false
  private recoveryArmed = false
  private musicMode: 'off' | 'menu' | 'main' = 'off'
  private musicStartedAt = 0
  private musicFilter: BiquadFilterNode | null = null
  private erosionNoise: { source: AudioBufferSourceNode; gain: GainNode; filter: BiquadFilterNode } | null = null

  constructor() {
    const Ctor = typeof window !== 'undefined' ? (window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext) : undefined
    this.ctx = Ctor ? new Ctor({ latencyHint: 'interactive' }) : null
    const ctx = this.ctx
    if (!ctx) return

    const limiter = ctx.createDynamicsCompressor()
    limiter.threshold.value = -10
    limiter.knee.value = 6
    limiter.ratio.value = 12
    limiter.attack.value = 0.003
    limiter.release.value = 0.25
    limiter.connect(ctx.destination)

    this.master = ctx.createGain()
    this.master.gain.value = 0
    this.master.connect(limiter)
    this.musicBus = ctx.createGain()
    this.musicBus.gain.value = DEFAULT_AUDIO_SETTINGS.music
    this.musicBus.connect(this.master)
    this.effectsBus = ctx.createGain()
    this.effectsBus.gain.value = DEFAULT_AUDIO_SETTINGS.effects
    this.effectsBus.connect(this.master)
    this.musicFilter = ctx.createBiquadFilter()
    this.musicFilter.type = 'lowpass'
    this.musicFilter.frequency.value = 20000
    this.musicFilter.Q.value = 0.6
    this.musicFilter.connect(this.musicBus)

    this.crowdFilter = ctx.createBiquadFilter()
    this.crowdFilter.type = 'lowpass'
    this.crowdFilter.frequency.value = 380
    this.crowdFilter.Q.value = 0.6
    this.crowdPan = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null
    this.crowdBus = ctx.createGain()
    this.crowdBus.gain.value = 0
    if (this.crowdPan) this.crowdFilter.connect(this.crowdPan).connect(this.crowdBus)
    else this.crowdFilter.connect(this.crowdBus)
    this.crowdBus.connect(this.effectsBus)

    const length = ctx.sampleRate * 2
    this.noise = ctx.createBuffer(1, length, ctx.sampleRate)
    const data = this.noise.getChannelData(0)
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1
  }

  /** Keep recovery inside trusted gestures; never restart an intentionally paused scene. */
  private recoverOnGesture = (event: Event) => {
    if (!event.isTrusted || this.explicitlyPaused || this.disposed || this.ctx?.state === 'running') return
    this.wakeContext(true)
  }

  private recoverOnVisible = () => {
    if (document.visibilityState === 'visible' && !this.explicitlyPaused && !this.disposed && this.ctx?.state !== 'running') {
      this.wakeContext(false)
    }
  }

  private armRecovery() {
    if (this.recoveryArmed || typeof document === 'undefined') return
    this.recoveryArmed = true
    // touchend is important on older iOS; click and pointerup cover newer browsers.
    for (const event of ['touchend', 'pointerup', 'click', 'keydown']) {
      document.addEventListener(event, this.recoverOnGesture, true)
    }
    document.addEventListener('visibilitychange', this.recoverOnVisible)
    window.addEventListener('pageshow', this.recoverOnVisible)
  }

  private disarmRecovery() {
    if (!this.recoveryArmed) return
    this.recoveryArmed = false
    for (const event of ['touchend', 'pointerup', 'click', 'keydown']) {
      document.removeEventListener(event, this.recoverOnGesture, true)
    }
    document.removeEventListener('visibilitychange', this.recoverOnVisible)
    window.removeEventListener('pageshow', this.recoverOnVisible)
  }

  private wakeContext(gesture: boolean) {
    const ctx = this.ctx
    if (!ctx || ctx.state === 'closed' || this.disposed || this.explicitlyPaused) return
    if (gesture) {
      // Where supported, declare this explicit game playback as media rather than a UI alert.
      // Feature detection keeps older Safari and Android/desktop browsers compatible.
      try {
        const nav = navigator as Navigator & { audioSession?: { type: string } }
        const appleTouch = /iPhone|iPad|iPod/.test(nav.userAgent) || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1)
        if (appleTouch && nav.audioSession) nav.audioSession.type = 'playback'
      } catch { /* Optional API; do not prevent Web Audio. */ }
    }
    try { if (ctx.state !== 'running') void ctx.resume().catch(() => {}) } catch {}
    if (gesture) {
      // A tiny silent buffer must be started synchronously in the actual user gesture.
      // Match the context sample rate and release the node immediately afterward.
      try {
        const silent = ctx.createBufferSource()
        silent.buffer = ctx.createBuffer(1, Math.max(1, Math.ceil(ctx.sampleRate * 0.02)), ctx.sampleRate)
        silent.connect(ctx.destination)
        silent.onended = () => silent.disconnect()
        silent.start()
      } catch { /* A failed unlock probe must not discard the entire audio engine. */ }
    }
  }

  /** Called directly from Connect and Stage Start, before any async transition. */
  unlock() {
    if (!this.ctx || this.disposed) return
    this.explicitlyPaused = false
    this.armRecovery()
    this.wakeContext(true)
    this.applyMaster(0.35)
  }

  preload(slots: readonly Slot[] = Object.keys(AUDIO_SLOTS) as Slot[]) {
    if (!this.ctx || this.loading) return this.loading ?? Promise.resolve()
    const ctx = this.ctx
    this.loading = Promise.all(
      slots.filter((slot) => (slot !== 'endingMusic' && slot !== 'rankingEdit') || ENDING_MUSIC_ENABLED).map(async (slot) => {
        try {
          const res = await fetch(AUDIO_SLOTS[slot])
          const type = res.headers.get('content-type') ?? ''
          if (!res.ok || type.includes('text/html')) throw new Error('missing')
          const buffer = await ctx.decodeAudioData(await res.arrayBuffer())
          this.buffers.set(slot, buffer)
        } catch {
          this.buffers.set(slot, null)
        }
      }),
    ).then(() => {
      if (this.disposed) return
      for (const [slot, level] of this.desired) this.setLoop(slot, level, 1.2)
      if (this.musicMode === 'menu') this.startMenuMusic()
      else if (this.musicMode === 'main') this.startEndingMusic()
    })
    return this.loading
  }

  setSettings(settings: AudioSettings) {
    this.volume = Math.min(1, Math.max(0, settings.master))
    this.muted = settings.muted
    this.applyMaster(0.08)
    if (!this.ctx) return
    const now = this.ctx.currentTime
    this.musicBus?.gain.setTargetAtTime(Math.min(1, Math.max(0, settings.music)), now, 0.05)
    this.effectsBus?.gain.setTargetAtTime(Math.min(1, Math.max(0, settings.effects)), now, 0.05)
  }

  setVolume(volume: number) {
    this.volume = Math.min(1, Math.max(0, volume))
    this.applyMaster(0.08)
  }

  setMuted(muted: boolean) {
    this.muted = muted
    this.applyMaster(0.08)
  }

  private applyMaster(ramp: number) {
    if (!this.ctx || !this.master) return
    const target = this.muted ? 0 : this.volume * MAX_VOLUME
    const now = this.ctx.currentTime
    this.master.gain.cancelScheduledValues(now)
    this.master.gain.setValueAtTime(this.master.gain.value, now)
    this.master.gain.setTargetAtTime(target, now, ramp)
  }

  /** Crowd bed: level 0..1, openness 0 (muffled backstage) .. 1 (full arena), pan -1..1. */
  setCrowd(level: number, openness: number, pan: number) {
    if (!this.ctx || !this.crowdBus || !this.crowdFilter) return
    const now = this.ctx.currentTime
    this.crowdBus.gain.setTargetAtTime(level * 0.48, now, 0.25)
    this.crowdFilter.frequency.setTargetAtTime(380 * Math.pow(18000 / 380, openness), now, 0.3)
    this.crowdPan?.pan.setTargetAtTime(Math.max(-0.6, Math.min(0.6, pan)), now, 0.35)
  }

  /** Fades a looped file layer in or out; does nothing when the file is unavailable. */
  setLoop(slot: LoopSlot, level: number, fade = 0.6, offset = 0) {
    const ctx = this.ctx
    if (!ctx || !this.master || this.disposed) return
    this.desired.set(slot, level)
    const buffer = this.buffers.get(slot)
    let loop = this.loops.get(slot)
    if (!buffer) return
    if (!loop) {
      if (level <= 0) return
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.loop = true
      if (slot === 'endingMusic') source.loopStart = offset
      const gain = ctx.createGain()
      gain.gain.value = 0
      source.connect(gain).connect(slot === 'crowd' && this.crowdFilter ? this.crowdFilter : slot === 'endingMusic' ? (this.musicBus ?? this.master) : (this.effectsBus ?? this.master))
      source.start(0, offset)
      loop = { source, gain }
      this.loops.set(slot, loop)
    }
    loop.gain.gain.setTargetAtTime(level, ctx.currentTime, fade / 3)
  }

  shutter(level = 0.55) {
    if (this.playFile('shutter', level)) return
    const ctx = this.ctx
    if (!ctx || !this.master || !this.noise) return
    const t = ctx.currentTime
    for (const [offset, freq, gainValue] of [[0, 4200, 1], [0.075, 2600, 0.7]] as const) {
      const src = ctx.createBufferSource()
      src.buffer = this.noise
      const band = ctx.createBiquadFilter()
      band.type = 'bandpass'
      band.frequency.value = freq
      band.Q.value = 1.4
      const g = ctx.createGain()
      g.gain.setValueAtTime(0, t + offset)
      g.gain.linearRampToValueAtTime(level * gainValue, t + offset + 0.002)
      g.gain.exponentialRampToValueAtTime(0.0001, t + offset + 0.05)
      src.connect(band).connect(g).connect(this.effectsBus ?? this.master)
      src.start(t + offset, Math.random())
      src.stop(t + offset + 0.08)
    }
  }

  whoosh(level = 0.35, duration = 0.9) {
    if (this.playFile('whoosh', level)) return
    const ctx = this.ctx
    if (!ctx || !this.master || !this.noise) return
    const t = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = this.noise
    const band = ctx.createBiquadFilter()
    band.type = 'bandpass'
    band.Q.value = 0.9
    band.frequency.setValueAtTime(300, t)
    band.frequency.exponentialRampToValueAtTime(2600, t + duration * 0.55)
    band.frequency.exponentialRampToValueAtTime(700, t + duration)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(level, t + duration * 0.45)
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    const pan = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null
    src.connect(band).connect(g)
    if (pan) {
      pan.pan.setValueAtTime(-0.5, t)
      pan.pan.linearRampToValueAtTime(0.5, t + duration)
      g.connect(pan).connect(this.effectsBus ?? this.master)
    } else g.connect(this.effectsBus ?? this.master)
    src.start(t, Math.random())
    src.stop(t + duration + 0.05)
  }

  impact(level = 0.6) {
    if (this.playFile('impact', level)) return
    const ctx = this.ctx
    if (!ctx || !this.master || !this.noise) return
    const t = ctx.currentTime
    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(120, t)
    osc.frequency.exponentialRampToValueAtTime(38, t + 0.45)
    const og = ctx.createGain()
    og.gain.setValueAtTime(0.0001, t)
    og.gain.exponentialRampToValueAtTime(level, t + 0.012)
    og.gain.exponentialRampToValueAtTime(0.0001, t + 0.7)
    osc.connect(og).connect(this.effectsBus ?? this.master)
    osc.start(t)
    osc.stop(t + 0.75)

    const src = ctx.createBufferSource()
    src.buffer = this.noise
    const low = ctx.createBiquadFilter()
    low.type = 'lowpass'
    low.frequency.value = 1800
    const ng = ctx.createGain()
    ng.gain.setValueAtTime(level * 0.5, t)
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.16)
    src.connect(low).connect(ng).connect(this.effectsBus ?? this.master)
    src.start(t, Math.random())
    src.stop(t + 0.2)
  }

  /** Low, felt-more-than-heard stage floor rumble for each stair step. */
  rumble(level = 0.22) {
    const ctx = this.ctx
    if (!ctx || !this.master) return
    const t = ctx.currentTime
    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(62, t)
    osc.frequency.exponentialRampToValueAtTime(40, t + 0.25)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(level, t + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3)
    osc.connect(g).connect(this.effectsBus ?? this.master)
    osc.start(t)
    osc.stop(t + 0.35)
  }

  /** Keep the original menu loop; play the approved ranking edit once. */
  private startMusic(mode: 'menu' | 'main') {
    if (!ENDING_MUSIC_ENABLED || this.disposed) return
    const ctx = this.ctx
    const edit = mode === 'main' ? this.buffers.get('rankingEdit') : null
    const buffer = edit ?? this.buffers.get('endingMusic')
    const offset = edit ? 0 : mode === 'menu' ? MENU_START : MAIN_START
    const same = this.musicMode === mode && this.loops.has('endingMusic')
    this.musicMode = mode
    if (same || !ctx || !this.master || !buffer || buffer.duration <= offset) return
    const now = ctx.currentTime
    this.stopErosionNoise()
    this.retireMusic(0.055)
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.playbackRate.value = MUSIC_RATE
    source.loop = mode === 'menu'
    source.loopStart = mode === 'menu' ? MENU_START : 0
    source.loopEnd = mode === 'menu' ? MAIN_START : buffer.duration
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0, now)
    gain.gain.linearRampToValueAtTime(0.95, now + 0.055)
    this.musicFilter?.frequency.cancelScheduledValues(now)
    this.musicFilter?.frequency.setValueAtTime(20000, now)
    source.connect(gain).connect(this.musicFilter ?? this.master)
    this.loops.set('endingMusic', { source, gain })
    this.musicStartedAt = now
    source.onended = () => {
      if (this.loops.get('endingMusic')?.source === source) this.loops.delete('endingMusic')
      source.disconnect(); gain.disconnect()
    }
    source.start(now, offset)
  }

  startMenuMusic() { this.startMusic('menu') }
  startEndingMusic() { this.startMusic('main') }

  /** Audio clock for visual beats. Null if the music is unavailable. */
  mainMusicElapsed(): number | null {
    if (!this.ctx || this.ctx.state !== 'running' || this.musicMode !== 'main' || !this.loops.has('endingMusic')) return null
    return Math.max(0, this.ctx.currentTime - this.musicStartedAt)
  }

  /** Aim the existing 540 ms visual exit at the next two-second bar boundary. */
  waitForMenuBar(exitSeconds = 0.54) {
    const ctx = this.ctx
    if (!ctx || ctx.state !== 'running' || this.musicMode !== 'menu' || !this.loops.has('endingMusic')) return Promise.resolve()
    const elapsed = Math.max(0, ctx.currentTime - this.musicStartedAt)
    const remaining = Math.ceil((elapsed + exitSeconds) / 2) * 2 - elapsed - exitSeconds
    return new Promise<void>((resolve) => window.setTimeout(resolve, Math.max(0, remaining) * 1000))
  }

  private retireMusic(fade: number) {
    const loop = this.loops.get('endingMusic')
    if (!loop || !this.ctx) return
    const now = this.ctx.currentTime
    loop.gain.gain.cancelScheduledValues(now)
    loop.gain.gain.setTargetAtTime(0, now, Math.max(0.005, fade / 4))
    try { loop.source.stop(now + fade) } catch {}
    this.loops.delete('endingMusic')
    this.desired.delete('endingMusic')
  }

  stopEndingMusic(fade = 0.08) {
    this.musicMode = 'off'
    this.stopErosionNoise()
    this.retireMusic(fade)
  }

  /** Follow the visual clock: muffle the same song while interference replaces it. */
  setEndingErosion(progress: number) {
    const ctx = this.ctx
    if (!ctx || !this.master || this.disposed || this.musicMode !== 'main') return
    const p = Math.max(0, Math.min(1, progress))
    const now = ctx.currentTime
    this.musicFilter?.frequency.setTargetAtTime(18000 * Math.pow(1600 / 18000, p), now, .09)
    const music = this.loops.get('endingMusic')
    if (music) {
      // Shallow packet-loss dropouts only late in the sequence; leave playback clock intact.
      const dropout = 1
      music.gain.gain.setTargetAtTime(.95 * (1 - .48*Math.pow(p,3)) * dropout, now, .05)
    }
    if (p <= .12 || !this.noise) return
    if (!this.erosionNoise) {
      const source = ctx.createBufferSource()
      const gain = ctx.createGain()
      const filter = ctx.createBiquadFilter()
      source.buffer = this.noise
      source.loop = true
      filter.type = 'bandpass'; filter.frequency.value = 1400; filter.Q.value = .55
      gain.gain.value = 0
      source.connect(filter).connect(gain).connect(this.effectsBus ?? this.master)
      this.erosionNoise = {source,gain,filter}
      source.start()
    }
    const {gain,filter} = this.erosionNoise
    gain.gain.setTargetAtTime(.13 * Math.pow((p-.12)/.88,1.6), now, .08)
    filter.frequency.setTargetAtTime(850 + 1500*p, now, .12)
  }

  private stopErosionNoise() {
    const layer = this.erosionNoise
    const ctx = this.ctx
    if (!layer || !ctx) return
    this.erosionNoise = null
    const now = ctx.currentTime
    layer.gain.gain.cancelScheduledValues(now)
    layer.gain.gain.setTargetAtTime(0,now,.004)
    layer.source.onended = () => { layer.source.disconnect(); layer.filter.disconnect(); layer.gain.disconnect() }
    try { layer.source.stop(now+.018) } catch {}
  }

  voteClick() {
    const ctx = this.ctx
    if (!ctx || !this.master || !this.noise) return
    const source = ctx.createBufferSource()
    const filter = ctx.createBiquadFilter()
    const gain = ctx.createGain()
    source.buffer = this.noise
    filter.type = 'bandpass'
    filter.frequency.value = 2200
    filter.Q.value = 1.2
    gain.gain.setValueAtTime(0.12, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.035)
    source.connect(filter).connect(gain).connect(this.effectsBus ?? this.master)
    source.start()
    source.stop(ctx.currentTime + 0.04)
  }

  signalBreak() {
    const ctx = this.ctx
    if (!ctx || !this.master || !this.noise) return
    const source = ctx.createBufferSource()
    const filter = ctx.createBiquadFilter()
    const gain = ctx.createGain()
    source.buffer = this.noise
    filter.type = 'bandpass'
    filter.frequency.value = 1400
    gain.gain.setValueAtTime(0.12, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.45)
    source.connect(filter).connect(gain).connect(this.effectsBus ?? this.master)
    source.start()
    source.stop(ctx.currentTime + 0.46)
  }

  private playFile(slot: Slot, level: number) {
    const ctx = this.ctx
    const buffer = this.buffers.get(slot)
    if (!ctx || !this.master || !buffer) return false
    const src = ctx.createBufferSource()
    src.buffer = buffer
    const g = ctx.createGain()
    g.gain.value = level
    src.connect(g).connect(this.effectsBus ?? this.master)
    src.start()
    return true
  }

  /** Silences every layer without closing the context (used for replay). */
  resetLayers() {
    this.musicMode = 'off'
    this.stopErosionNoise()
    if (!this.ctx) return
    const now = this.ctx.currentTime
    for (const { source, gain } of this.loops.values()) {
      gain.gain.cancelScheduledValues(now)
      gain.gain.setTargetAtTime(0, now, 0.08)
      source.stop(now + 0.4)
    }
    this.loops.clear()
    this.desired.clear()
    this.crowdBus?.gain.setTargetAtTime(0, now, 0.08)
  }

  suspend() {
    this.explicitlyPaused = true
    void this.ctx?.suspend().catch(() => {})
  }

  resume() {
    this.explicitlyPaused = false
    this.wakeContext(true)
  }

  dispose(fade = 0.5) {
    if (this.disposed) return
    this.disposed = true
    this.disarmRecovery()
    this.stopErosionNoise()
    const ctx = this.ctx
    if (!ctx || !this.master) return
    const now = ctx.currentTime
    this.master.gain.cancelScheduledValues(now)
    this.master.gain.setValueAtTime(this.master.gain.value, now)
    this.master.gain.linearRampToValueAtTime(0, now + fade)
    window.setTimeout(() => {
      for (const { source } of this.loops.values()) {
        try {
          source.stop()
        } catch {}
      }
      this.loops.clear()
      void ctx.close().catch(() => {})
    }, fade * 1000 + 100)
  }
}
