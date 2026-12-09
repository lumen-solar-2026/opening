import { castAsset } from '@/components/title/cast'
import { ARTISTS } from './artists'
import { RANK_IDS, TICKER_LINES } from './ending-data'

export function EndingBroadcast() {
  return (
    <>
      <div className="eb-figs" data-figs aria-hidden="true">
        {RANK_IDS.map((id, index) => {
          const artist = ARTISTS.find((item) => item.id === id)!
          return (
            <div key={id} className="eb-fig" data-fig={id} data-tone={artist.group} style={{ left: `${(index + 0.5) * 12.5}%` }}>
              <span className="eb-rank" data-fig-rank>{String(index + 1).padStart(2, '0')}</span>
              <img src={castAsset(id, 'standing')} alt="" draggable={false} />
              <span className="eb-tag"><b>{artist.english}</b><i data-fig-votes>0</i></span>
            </div>
          )
        })}
      </div>

      <div className="eb-veil" data-veil aria-hidden="true" />

      <div className="eh" data-hud aria-hidden="true">
        <header className="eh-top" data-hud-top>
          <div className="eh-live"><i />LIVE</div>
          <div className="eh-title"><b>LUMEN &amp; SOLAR</b><small>FINAL STAGE VOTE / DAY 49</small></div>
          <div className="eh-total"><small>TOTAL VOTES</small><strong data-total>0</strong></div>
        </header>
        <ol className="eh-ladder" data-hud-ladder>
          {[0, 1, 2].map((rank) => (
            <li key={rank} data-ladder={rank}>
              <span className="eh-rank">{rank + 1}</span>
              <b data-ladder-name>-</b>
              <em data-ladder-delta>-</em>
              <span className="eh-votes" data-ladder-votes>0</span>
            </li>
          ))}
        </ol>
        <ul className="eh-chat" data-chat data-hud-chat />
        <div className="eh-ticker" data-hud-ticker>
          <div>
            {[0, 1].map((copy) => (
              <span key={copy}>{TICKER_LINES.map((line) => <em key={line}>{line}</em>)}</span>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}
