import type { CSSProperties } from 'react'
import { castAsset } from '@/components/title/cast'
import { ARTISTS } from './artists'

/** Fixed camera: existing portraits are invaded by progressively denser comments. */
export function EndingFinale() {
  return (
    <>
      <section className="overload" data-overload aria-hidden="true">
        <div className="overload-cast" data-overload-cast>
          {ARTISTS.map((artist) => (
            <div className="overload-portrait" data-group={artist.group} key={artist.id}>
              <img src={castAsset(artist.id, 'standing')} alt="" draggable={false} loading="eager" decoding="sync" />
              <span>{artist.name}<small>{artist.english}</small></span>
            </div>
          ))}
        </div>
        <header className="overload-header"><span>● LIVE / LUMEN &amp; SOLAR</span><span>EVERYONE IS WATCHING.</span></header>
        <div className="overload-veil" data-overload-veil />
        <div className="overload-comments">
          {Array.from({ length: 76 }, (_, i) => {
            // Fixed positions: no random movement or jumping camera.
            const x = i < 8 ? [6, 53, 14, 58, 31, 4, 57, 25][i] : 3 + (i * 37 % 86)
            const y = i < 8 ? [22, 38, 62, 18, 50, 79, 70, 32][i] : 8 + (i * 29 % 82)
            const style = { '--x': `${x}%`, '--y': `${y}%`, '--size': `${1 + (i * 7 % 13) / 10}`, '--angle': `${i % 5 === 0 ? -3 : i % 7 === 0 ? 2 : 0}deg` } as CSSProperties
            return <div key={i} className="overload-comment" data-overload-comment data-raw={i >= 24} style={style}><small data-user /><span data-text /></div>
          })}
        </div>
      </section>
      <div className="overload-signal" data-signal-screen aria-hidden="true">
        <canvas data-signal-canvas width={320} height={180} />
        <div className="overload-tears" aria-hidden="true"><i/><i/><i/></div>
        <div className="overload-white" data-signal-white />
      </div>
      <div className="overload-shutdown" data-shutdown aria-hidden="true"><i data-shutdown-line /></div>
      <div className="ending-blackout" data-blackout aria-hidden="true" />
    </>
  )
}
