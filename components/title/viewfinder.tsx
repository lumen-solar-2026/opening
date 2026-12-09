'use client'

import { useEffect, useState } from 'react'

function pad(n: number) {
  return n.toString().padStart(2, '0')
}

function useTicker(playing: boolean) {
  const [t, setT] = useState(0)
  useEffect(() => {
    if (!playing) return
    const id = setInterval(() => setT((v) => v + 1), 1000)
    return () => clearInterval(id)
  }, [playing])
  return t
}

const BASE_VIEWERS = 4_981_207

export function Viewfinder({ playing }: { playing: boolean }) {
  const t = useTicker(playing)
  const time = `${pad(Math.floor(t / 3600))}:${pad(Math.floor(t / 60) % 60)}:${pad(t % 60)}`
  const viewers = (BASE_VIEWERS + t * 37 + ((t * 7919) % 113)).toLocaleString('ko-KR')

  const corner = { width: '3.2cqw', height: '3.2cqw', borderColor: 'var(--bone)', borderStyle: 'solid', borderWidth: 0 } as const
  const bw = '0.22cqw'

  return (
    <div className="in-fade pointer-events-none absolute inset-0 z-40 font-sans text-bone" style={{ animationDelay: '0.9s' }}>
      <span className="absolute" style={{ ...corner, left: '1.8cqw', top: '1.8cqw', borderTopWidth: bw, borderLeftWidth: bw }} />
      <span className="absolute" style={{ ...corner, right: '1.8cqw', top: '1.8cqw', borderTopWidth: bw, borderRightWidth: bw }} />
      <span className="absolute" style={{ ...corner, left: '1.8cqw', bottom: '1.8cqw', borderBottomWidth: bw, borderLeftWidth: bw }} />
      <span className="absolute" style={{ ...corner, right: '1.8cqw', bottom: '1.8cqw', borderBottomWidth: bw, borderRightWidth: bw }} />

      <div className="hud-text hud-rec absolute flex items-center font-bold" style={{ left: '3cqw', top: '2.6cqw', gap: '0.6cqw', fontSize: 'max(1.1cqw, 11px)' }}>
        <span className="blink inline-block rounded-full bg-alert" style={{ width: '0.9cqw', height: '0.9cqw' }} />
        <span className="font-display tracking-widest" style={{ fontSize: '1.3cqw' }}>REC</span>
        <span className="tabular-nums">{time}</span>
      </div>

      <div className="hud-text hud-viewers absolute text-right" style={{ right: '3cqw', top: '2.6cqw', fontSize: 'max(0.95cqw, 10px)', lineHeight: 1.5 }}>
        <div className="font-bold">
          실시간 시청자 <span className="tabular-nums text-alert">{viewers}</span>명
        </div>
        <div className="hud-camera-meta opacity-85 tabular-nums">ISO 3200 · 1/60 · F2.8 · 4K</div>
      </div>

      <div className="hud-text hud-legal absolute opacity-90" style={{ left: '3cqw', bottom: '2.6cqw', fontSize: 'max(0.85cqw, 9px)', lineHeight: 1.5 }}>
        <div>본 작품은 픽션이며 실존 인물·단체와 무관합니다.</div>
        <div className="font-display tracking-widest">© 2026 LUMEN &amp; SOLAR PROJECT · PROTOTYPE v0.1</div>
      </div>

      <div className="hud-text hud-battery absolute flex items-center" style={{ right: '3cqw', bottom: '2.6cqw', gap: '0.5cqw', fontSize: 'max(0.85cqw, 9px)' }}>
        <span className="opacity-90">배터리</span>
        <span className="flex" style={{ gap: '0.15cqw', border: '0.12cqw solid var(--bone)', padding: '0.15cqw' }}>
          <span className="bg-alert" style={{ width: '0.5cqw', height: '0.7cqw' }} />
          <span className="bg-bone/20" style={{ width: '0.5cqw', height: '0.7cqw' }} />
          <span className="bg-bone/20" style={{ width: '0.5cqw', height: '0.7cqw' }} />
        </span>
      </div>

      {/* centre crosshair */}
      <span className="absolute left-1/2 top-1/2 bg-bone/50" style={{ width: '2cqw', height: '0.1cqw', translate: '-50% -50%' }} />
      <span className="absolute left-1/2 top-1/2 bg-bone/50" style={{ width: '0.1cqw', height: '2cqw', translate: '-50% -50%' }} />

      {/* side exposure scale */}
      <div className="absolute flex flex-col items-end" style={{ right: '1.1cqw', top: '35%', gap: '0.55cqw' }}>
        {Array.from({ length: 11 }).map((_, i) => (
          <span key={i} className={i === 6 ? 'bg-alert' : 'bg-bone/60'} style={{ height: '0.1cqw', width: i % 5 === 0 ? '1cqw' : '0.5cqw' }} />
        ))}
      </div>
    </div>
  )
}
