'use client'

import { useEffect, useRef, useState } from 'react'
import { Volume2, VolumeX, X } from 'lucide-react'
import { DEFAULT_AUDIO_SETTINGS, type AudioSettings } from './audio-engine'

export function AudioSettingsControl({ value, onChange }: { value: AudioSettings; onChange: (value: AudioSettings) => void }) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false) }
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); trigger.current?.focus() }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', key, true)
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', key, true) }
  }, [open])
  return (
    <div ref={root} className="game-audio-settings">
      <button ref={trigger} className="game-audio-toggle" type="button" onClick={() => setOpen(v => !v)} aria-label="음량 설정" aria-expanded={open} aria-controls="game-audio-panel">
        {value.muted || value.master === 0 ? <VolumeX size={20} /> : <Volume2 size={20} />}
      </button>
      {open && <section id="game-audio-panel" className="game-audio-panel" aria-label="음량 설정">
        <header><strong> AUDIO / 음량 설정</strong><button type="button" onClick={() => {setOpen(false); trigger.current?.focus()}} aria-label="음량 설정 닫기"><X size={20} /></button></header>
        {([['master', '전체 음량'], ['music', '배경음악'], ['effects', '효과음']] as const).map(([key, label]) => (
          <label key={key} className="game-audio-range"><span>{label}<output>{Math.round(value[key] * 100)}%</output></span>
            <input type="range" min={0} max={100} step={1} value={Math.round(value[key] * 100)} onChange={e => onChange({ ...value, [key]: Number(e.target.value) / 100 })} />
          </label>
        ))}
        <footer><button type="button" aria-pressed={value.muted} onClick={() => onChange({ ...value, muted: !value.muted })}>{value.muted ? '음소거 해제' : '음소거'}</button><button type="button" onClick={() => onChange({ ...DEFAULT_AUDIO_SETTINGS })}>기본값</button></footer>
      </section>}
    </div>
  )
}
