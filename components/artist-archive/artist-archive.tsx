'use client'

import { publicAsset } from '@/lib/public-asset'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { ArrowUpRight, Maximize2, X } from 'lucide-react'
import { castAsset, type CastId } from '@/components/title/cast'
import { ARTISTS, type Artist } from './artists'
import { ArchiveComments } from './archive-comments'
import { createCommentDeck } from './comment-deck'
import './artist-archive.css'

type ArchiveProps = { onStageStart?: () => Promise<void>; onStageReady?: () => void }
type View = 'sns' | 'full' | null

function ImageView({ artist, view, onClose }: { artist: Artist; view: Exclude<View, null>; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const node = dialog.current
    if (node && !node.open) node.showModal()
  }, [])
  return (
    <dialog ref={dialog} className="archive-dialog" onClose={onClose} onClick={(event) => { if (event.target === event.currentTarget) onClose() }} aria-label={`${artist.name} ${view === 'sns' ? 'SNS 이미지 확대' : '전신 보기'}`}>
      <div className="archive-dialog-inner">
        <div className="archive-dialog-head"><span>{artist.english} / {view === 'sns' ? 'SOCIAL FEED' : 'FULL VIEW'}</span><button type="button" onClick={onClose} aria-label="닫기"><X size={22} /></button></div>
        <img src={castAsset(artist.id, view === 'sns' ? 'sns' : 'standing')} alt={view === 'sns' ? `${artist.name}의 SNS 원본 이미지` : `${artist.name}의 전신 이미지`} />
      </div>
    </dialog>
  )
}

export function ArtistArchive({ onStageStart, onStageReady }: ArchiveProps) {
  const [selected, setSelected] = useState<CastId>('jun')
  const [previous, setPrevious] = useState<CastId | null>(null)
  const [viewed, setViewed] = useState<Set<CastId>>(() => new Set(['jun']))
  const [view, setView] = useState<View>(null)
  const [direction, setDirection] = useState(1)
  const [leaving, setLeaving] = useState(false)
  const [preparing, setPreparing] = useState(false)
  const history = useRef<ReturnType<typeof createCommentDeck> | null>(null)
  if (!history.current) history.current = createCommentDeck()
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const artist = ARTISTS.find((item) => item.id === selected)!
  const oldArtist = ARTISTS.find((item) => item.id === previous)
  const index = ARTISTS.findIndex((item) => item.id === selected)

  useEffect(() => {
    ARTISTS.forEach((item) => { const image = new window.Image(); image.src = castAsset(item.id, 'standing'); void image.decode().catch(() => {}) })
    const backstage = new window.Image(); backstage.src = publicAsset("/img/backstage-final.png"); void backstage.decode().catch(() => {})
    void document.fonts.ready
    return () => { if (timer.current) clearTimeout(timer.current) }
  }, [])

  function select(id: CastId) {
    if (id === selected) return
    if (timer.current) clearTimeout(timer.current)
    setDirection(ARTISTS.findIndex((item) => item.id === id) > index ? 1 : -1)
    setPrevious(selected)
    setSelected(id)
    if (window.matchMedia('(max-width: 767px) and (orientation: portrait)').matches) document.querySelector('.archive-stage')?.scrollTo({ top: 0, behavior: 'auto' })
    setViewed((current) => new Set(current).add(id))
    timer.current = setTimeout(() => setPrevious(null), 800)
  }

  return (
    <main className="archive font-sans" data-leaving={leaving} data-group={artist.group} style={{ '--direction': direction, '--portrait-scale': artist.scale, '--artist-index': index } as CSSProperties} onPointerMove={(event) => {
      if (event.pointerType !== 'mouse') return
      const rect = event.currentTarget.getBoundingClientRect()
      event.currentTarget.style.setProperty('--pointer-x', String((event.clientX - rect.left) / rect.width - 0.5))
      event.currentTarget.style.setProperty('--pointer-y', String((event.clientY - rect.top) / rect.height - 0.5))
    }} onPointerLeave={(event) => {
      event.currentTarget.style.setProperty('--pointer-x', '0')
      event.currentTarget.style.setProperty('--pointer-y', '0')
    }}>
      <div className="archive-texture" aria-hidden="true" />
      <header className="archive-header">
        <div className="archive-brand"><span className="archive-live-dot" /> LUMEN <span>&amp;</span> SOLAR <small> / ARTIST ARCHIVE</small></div>
        <div className="archive-broadcast"><span>● REC</span> <span>CAM 01</span> <span>LIVE FEED</span></div>
      </header>

      <section className="archive-stage" aria-label="아티스트 프로필">
        <div className="archive-backdrop" aria-hidden="true"><span className="archive-group-word">{artist.group.toUpperCase()}</span><span className="archive-number">{String(index + 1).padStart(2, '0')}</span><span className="archive-diagonal" /></div>
        <div className="archive-frame" aria-hidden="true"><span>⌜</span><span>⌝</span><span>⌞</span><span>⌟</span></div>
        <div className="archive-portrait-zone" aria-hidden="true">
          {oldArtist && <img key={`old-${oldArtist.id}`} className="archive-portrait archive-portrait-out" src={castAsset(oldArtist.id, 'standing')} alt="" />}
          <img key={artist.id} className="archive-portrait archive-portrait-in" src={castAsset(artist.id, 'standing')} alt="" />
        </div>
        <div className="archive-hero-copy" key={`name-${artist.id}`}><span className="archive-label">ARTIST FILE / {String(index + 1).padStart(2, '0')}</span><h1>{artist.english}</h1><span className="archive-hero-group">{artist.group.toUpperCase()} / MEMBER</span></div>
        <div className="archive-info" key={`info-${artist.id}`}>
          <div className="archive-info-head"><div><span className="archive-label">PROFILE / 공개 프로필</span><h2>{artist.name}</h2>{artist.realName && <p className="archive-real">본명 {artist.realName}</p>}</div><span className="archive-info-number">{String(index + 1).padStart(2, '0')}<small> / 08</small></span></div>
          <dl className="archive-details"><div><dt>POSITION</dt><dd>{artist.role}</dd></div><div><dt>BIRTH</dt><dd>{artist.birthday}</dd></div><div><dt>HEIGHT</dt><dd>{artist.height}</dd></div></dl>
          <div className="archive-social-row"><button className="archive-social" onClick={() => setView('sns')} type="button" aria-label={`${artist.name} SNS 이미지 확대`}><img src={castAsset(artist.id, 'sns')} alt="" /><span>SOCIAL FEED <ArrowUpRight size={15} /></span></button><div className="archive-social-copy"><span className="archive-label">FROM THE FEED</span><p>무대 밖의<br />또 다른 순간.</p><button type="button" className="archive-full" onClick={() => setView('full')}><Maximize2 size={14} /> FULL VIEW</button></div></div>
          <ArchiveComments key={artist.id} artist={artist} history={history} />
        </div>
        <span className="archive-side-code" aria-hidden="true">EVERYONE IS WATCHING / LUMEN &amp; SOLAR</span>
      </section>

      <footer className="archive-footer">
        <div className="archive-footer-top"><div><span className="archive-label">SELECT ARTIST</span><span className="archive-footer-hint">열람할 아티스트를 선택하세요</span></div><span className="archive-progress" role="status">VIEWED <strong>{String(viewed.size).padStart(2, '0')}</strong> / 08</span></div>
        <nav className="archive-nav" aria-label="아티스트 선택">{ARTISTS.map((item, i) => <button key={item.id} type="button" data-active={selected === item.id} data-viewed={viewed.has(item.id)} data-tone={item.group} aria-current={selected === item.id ? 'true' : undefined} onClick={() => select(item.id)}><span>{String(i + 1).padStart(2, '0')}</span><strong><span className="archive-nav-full">{item.english}</span><span className="archive-nav-short">{item.id === 'jun' ? 'JUN' : item.english}</span></strong><i aria-hidden="true" /></button>)}</nav>
        {viewed.size === ARTISTS.length && <div className="archive-ready" role="status"><span>무대에 오를 준비가 됐나요?</span><button type="button" onClick={() => { if (!onStageReady || leaving || preparing) return; setPreparing(true); const ready = onStageStart?.() ?? Promise.resolve(); void ready.finally(() => { setLeaving(true); timer.current = setTimeout(onStageReady, 540) }) }} disabled={!onStageReady || leaving || preparing}>{preparing ? '무대 준비 중…' : '무대에 오르기'} <ArrowUpRight size={17} /></button></div>}
        <a className="archive-audio-credits" href={publicAsset("/audio/credits.html")} target="_blank" rel="noopener noreferrer">AUDIO CREDITS ↗</a>
      </footer>
      {view && <ImageView artist={artist} view={view} onClose={() => setView(null)} />}
    </main>
  )
}
