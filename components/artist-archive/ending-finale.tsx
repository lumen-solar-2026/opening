import type { CSSProperties } from 'react'
import { castAsset } from '@/components/title/cast'
import { ARTISTS } from './artists'

/** Fixed camera: existing portraits are invaded by progressively denser comments. */
export function EndingFinale() {
  return (
    <>
      <section className="overload" data-overload aria-hidden="true">
        <div className="overload-cast" data-overload-cast>
          {ARTISTS.map((artist, i) => (
            <div className="overload-portrait" data-silhouette key={artist.id}
              style={{ '--lift': `${[8, 15, 5, 12, 9, 15, 5, 12][i]}%`, '--figure-height': `${[80, 72, 85, 76, 77, 69, 82, 73][i]}%` } as CSSProperties}>
              <img data-silhouette-core src={castAsset(artist.id, 'standing')} alt="" draggable={false} loading="eager" decoding="sync" />
              <img data-silhouette-fragments src={castAsset(artist.id, 'standing')} alt="" draggable={false} loading="eager" decoding="async" />
            </div>
          ))}
        </div>
        <div className="overload-veil" data-overload-veil />
        <div className="overload-comments">
          {Array.from({ length: 76 }, (_, i) => {
            // Fixed positions: no random movement or jumping camera.
            const x = i < 8 ? [25, 72, 28, 73, 47, 22, 75, 43][i] : 12 + (i * 37 % 77)
            const y = i < 8 ? [17, 29, 49, 65, 36, 76, 15, 85][i] : 9 + (i * 29 % 79)
            const style = { '--x': `${x}%`, '--y': `${y}%`, '--size': `${.85 + (i * 7 % 13) / 12}`, '--angle': `${i % 5 === 0 ? -3 : i % 7 === 0 ? 2 : 0}deg` } as CSSProperties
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
