'use client'

import { useEffect, useLayoutEffect, useRef, useState, type MutableRefObject } from 'react'
import type { Artist } from './artists'
import type { CommentKind } from './live-comments-data'
import type { createCommentDeck } from './comment-deck'

type LiveComment = { id: number; text: string; user: string; kind: CommentKind }
type History = ReturnType<typeof createCommentDeck>
const USERS = ['달빛무대', 'lumen_97', '별사탕', 'solar_fan', '오늘도본방', 'm0onlight', '무대덕후', 'stage.zip', 'ㅇㅇ', 'vote_24', '익명123', 'fan_archive']
const pick = <T,>(items: T[]) => items[Math.floor(Math.random() * items.length)]

export function ArchiveComments({ artist, history }: { artist: Artist; history: MutableRefObject<History | null> }) {
  const [comments, setComments] = useState<LiveComment[]>([])
  const stream = useRef<HTMLDivElement>(null)
  const positions = useRef(new Map<string, number>())

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    let sequence = 0
    const started = performance.now()
    const add = () => {
      const elapsed = (performance.now() - started) / 1000
      const kinds: CommentKind[] = elapsed < 5 ? ['positive', 'positive', 'general'] : elapsed < 10 ? ['positive', 'general', 'question'] : ['positive', 'general', 'question', 'hostile']
      const kind = pick(kinds)
      const entry = history.current?.take(artist.id, kind)
      if (!entry) return
      const comment = { id: sequence++, ...entry, user: pick(USERS) }
      setComments((current) => [...current, comment].slice(-6))
      timer = setTimeout(add, 900 + Math.random() * 1100)
    }
    add()
    return () => clearTimeout(timer)
  }, [artist.id, history])

  useLayoutEffect(() => {
    const nodes = Array.from(stream.current?.querySelectorAll<HTMLElement>('[data-comment-id]') ?? [])
    const next = new Map<string, number>()
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const animations: Animation[] = []
    nodes.forEach((node) => {
      const id = node.dataset.commentId!
      const top = node.getBoundingClientRect().top
      const previous = positions.current.get(id)
      next.set(id, top)
      if (!reduced && previous !== undefined && Math.abs(previous - top) > 1) {
        animations.push(node.animate([{ transform: `translateY(${previous - top}px)` }, { transform: 'translateY(0)' }], { duration: 350, easing: 'ease-out' }))
      }
    })
    positions.current = next
    return () => animations.forEach((animation) => animation.cancel())
  }, [comments])

  return (
    <aside className="archive-comments" aria-label={`${artist.name} 실시간 댓글`}>
      <span className="archive-label">LIVE COMMENTS <span aria-hidden="true">✦</span></span>
      <div ref={stream} className="archive-comment-stream" aria-live="off">
        {comments.map((comment) => <p className="archive-comment" data-comment-id={comment.id} data-hostile={comment.kind === 'hostile'} key={comment.id}><span>{comment.user}</span>{comment.text}</p>)}
      </div>
    </aside>
  )
}
