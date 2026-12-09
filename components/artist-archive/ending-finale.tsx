'use client'

import { publicAsset } from '@/lib/public-asset'

import { useEffect, useRef, useState } from 'react'
import { ARTISTS } from './artists'
import { RANK_IDS } from './ending-data'
import type { CastId } from '@/components/title/cast'

const REPLIES = [
  ['@moonlight_04', '다들 끝까지 응원해요'],
  ['@onair_24', '지금도 투표 가능한 거죠?'],
  ['@vote_again', '그래서 다음 무대 언제임?'],
  ['@stagewatch', '그냥 계속 하겠다는 거네'],
]

function OfficialHead({ label }: { label: string }) {
  return <div className="ending-official-head"><span className="ending-brand">L/S</span><div><b>LUMEN &amp; SOLAR <span className="ending-verified">✓</span></b><small>@lumen_solar_official · 지금</small></div><span className="ending-notice-tag">{label}</span></div>
}

export function EndingSejun() {
  return (
    <div className="es" data-es>
      <svg aria-hidden="true" width="0" height="0" style={{ position: 'absolute', pointerEvents: 'none' }}>
        <defs><filter id="backstage-faded-film" colorInterpolationFilters="sRGB">
          <feColorMatrix type="saturate" values="0" />
          <feComponentTransfer>
            <feFuncR type="table" tableValues="0.105 0.235 0.47 0.73 0.98" />
            <feFuncG type="table" tableValues="0.15 0.34 0.51 0.66 0.89" />
            <feFuncB type="table" tableValues="0.18 0.36 0.46 0.54 0.74" />
          </feComponentTransfer>
        </filter></defs>
      </svg>
      <img className="es-img" data-es-img src={publicAsset("/img/backstage-final.png")} alt="" draggable={false} />
      <div className="ending-notice" data-notice>
        <article className="ending-official">
          <OfficialHead label="NOTICE" />
          <p className="ending-official-text">그래도,<br />무대는 계속됩니다!</p>
          <div className="ending-reactions">실시간 반응 <span data-reactions>12,480</span></div>
          <div className="ending-replies">{REPLIES.map(([user, text]) => <p key={user} data-reply><b>{user} · 지금</b><span>{text}</span></p>)}</div>
        </article>
      </div>
    </div>
  )
}

export function EndingFinale({ active, damaged, onConfirm, onSubmit }: { active: boolean; damaged: boolean; onConfirm: () => void; onSubmit: () => void }) {
  const [chosen, setChosen] = useState<CastId | ''>('')
  const [processing, setProcessing] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current) }, [])
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!chosen || timer.current !== null || damaged || !active) return
    setProcessing(true)
    onConfirm()
    timer.current = setTimeout(onSubmit, 850)
  }
  return (
    <>
      <div className="ending-vote" data-ef aria-hidden={!active} inert={!active}>
        <form className="ending-vote-card" data-vote-card data-damaged={damaged} onSubmit={submit}>
          <OfficialHead label="LIVE" />
          <h2>당신의 아이돌에게 투표해주세요.</h2>
          <p>응원하는 아이돌 한 명을 선택해주세요.</p>
          <fieldset className="ending-vote-choices" disabled={processing || damaged}>
            <legend className="sr-only">아이돌 선택</legend>
            {RANK_IDS.map((id) => {
              const artist = ARTISTS.find((item) => item.id === id)!
              return <label key={id}><input type="radio" name="idol-vote" value={id} checked={chosen === id} onChange={() => setChosen(id)} /><span>{artist.name}</span><small data-group={artist.group}>{artist.group.toUpperCase()}</small></label>
            })}
          </fieldset>
          <button className="ending-vote-action" type="submit" disabled={!chosen || processing || damaged}>{damaged ? '연결 중…' : processing ? '처리 중…' : '투표하기!'}</button>
          <div className="ending-vote-status" role="status">{damaged ? '연결이 불안정합니다…' : processing ? '서버 응답 대기 중' : '실시간 투표 진행 중'}</div>
          <div className="ending-noise" data-vote-noise aria-hidden="true">{Array.from({ length: 10 }, (_, index) => <i key={index} data-noise-band />)}</div>
        </form>
      </div>
      <div className="broadcast-signal" data-signal-screen aria-hidden="true">
        <canvas data-signal-canvas width={320} height={180} />
        <div className="broadcast-tears">{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ top: `${i * 7.3}%`, height: `${2 + (i * 7 % 6)}%`, '--band': i } as React.CSSProperties} />)}</div>
        <div className="broadcast-loss">SIGNAL LOST <span> / CONNECTION INTERRUPTED</span></div>
      </div>
      <div className="ending-blackout" data-blackout aria-hidden="true" />
    </>
  )
}
