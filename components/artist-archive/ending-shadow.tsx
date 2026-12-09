'use client'

import type { CSSProperties } from 'react'
import { castAsset } from '@/components/title/cast'
import { ARTISTS } from './artists'
import { RANK_IDS } from './ending-data'

export function EndingShadow() {
  return (
    <div className="kinetic" data-kinetic aria-label="실시간 인기 투표 순위">
      <div className="kinetic-red" data-red aria-hidden="true" />
      <div className="kinetic-texture" aria-hidden="true" />
      {RANK_IDS.map((id, index) => {
        const artist = ARTISTS.find((item) => item.id === id)!
        const positions = [
          [5, 17], [58, 21], [29, 34], [60, 48], [22, 68],
          [64, 12], [4, 43], [46, 30], [26, 64], [68, 57],
          [12, 24], [50, 74], [62, 38], [12, 59], [68, 83],
        ]
        const leftSide = index === 2 || index === 5
        const lines = positions.map(([left, top], line) => {
          const focus = line === 6 || line === 11
          return { focus, left: left + ((index * 7 + line * 3) % 9) - 4, top: top + ((index * 3 + line) % 5) - 2 }
        })
        return (
          <section className="kinetic-scene" data-scene={index} data-side={index === 2 || index === 5 ? 'left' : 'right'} key={id} aria-label={`${artist.name} 순위 ${index + 1}`}>
            <div className="kinetic-angles" data-angles aria-hidden="true" />
            <div className="kinetic-atmosphere" style={{ opacity: .15 + index * .08 }} aria-hidden="true" />
            <div className="kinetic-number" data-number aria-hidden="true">{String(index + 1).padStart(2, '0')}</div>
            <header className="kinetic-header"><span>● LIVE VOTING / RANK</span><span>{artist.group.toUpperCase()} / ON AIR</span></header>
            <div className="kinetic-info" data-info>
              <span className="kinetic-tag">#{String(index + 1).padStart(2, '0')} / 08</span>
              <h2>{artist.english}</h2>
              <p>{artist.name} <span>/ {artist.group.toUpperCase()}</span></p>
              <div className="kinetic-votes"><b data-votes={id}>0</b> <span>VOTES AND COUNTING</span></div>
            </div>
            {(['back', 'middle', 'front'] as const).map((depth, layer) => (
              <div className={`kinetic-depth kinetic-depth--${depth}`} data-depth={depth} key={depth} aria-hidden="true">
                <div className="kinetic-plane">
                  {lines.slice(layer * 5, layer * 5 + 5).map((line, offset) => {
                    const n = layer * 5 + offset
                    return <span key={n} className="kinetic-comment" data-comment={n} data-focus={line.focus} style={{ [leftSide ? 'right' : 'left']: `${line.left}%`, top: `${line.top}%` } as CSSProperties} />
                  })}
                </div>
              </div>
            ))}
            <div className="kinetic-figure" data-figure aria-hidden="true">
              <img src={castAsset(id, 'standing')} alt="" draggable={false} loading="eager" decoding="async" />
            </div>
            <div className="kinetic-topline" aria-hidden="true">PUBLIC PERCEPTION / REALTIME</div>
            <div className="kinetic-stripe" aria-hidden="true"><span>LIVE RANKING　/　YOUR VOTE COUNTS　/　EVERYONE IS WATCHING　/　LIVE RANKING　/　YOUR VOTE COUNTS　/　EVERYONE IS WATCHING</span></div>
          </section>
        )
      })}
    </div>
  )
}
