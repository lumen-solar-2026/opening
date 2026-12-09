import gsap from 'gsap'
import type { CastId } from '@/components/title/cast'
import { ARTISTS } from './artists'
import { CHEERS, RANK_IDS, WHISPERS, votesAt } from './ending-data'

export type Mood = { dark: number }

const format = (value: number) => value.toLocaleString('en-US')

function startChat(list: HTMLElement | null, mood: Mood) {
  if (!list) return () => {}
  let index = 0
  const add = () => {
    const pool = mood.dark > 0.5 && index % 3 === 1 ? WHISPERS : CHEERS
    const [user, text] = pool[index % pool.length]
    index += 1
    const item = document.createElement('li')
    const name = document.createElement('b')
    const body = document.createElement('span')
    name.textContent = user
    body.textContent = text
    item.append(name, body)
    list.append(item)
    gsap.from(item, { opacity: 0, y: 18, duration: 0.35, ease: 'power2.out' })
    while (list.children.length > 6) list.firstElementChild?.remove()
  }
  add()
  const timer = window.setInterval(add, 900)
  return () => window.clearInterval(timer)
}

/** Drives vote counters, rank order and chat. Runs on the GSAP ticker so it keeps moving after the timeline ends. */
export function startLiveVotes(root: HTMLElement, mood: Mood) {
  const english = Object.fromEntries(ARTISTS.map((artist) => [artist.id, artist.english])) as Record<CastId, string>
  const figures = new Map(RANK_IDS.map((id) => [id, root.querySelector<HTMLElement>(`[data-fig="${id}"]`)]))
  const total = root.querySelector<HTMLElement>('[data-total]')
  const ladder = [0, 1, 2].map((rank) => {
    const row = root.querySelector<HTMLElement>(`[data-ladder="${rank}"]`)
    return {
      row,
      name: row?.querySelector<HTMLElement>('[data-ladder-name]'),
      delta: row?.querySelector<HTMLElement>('[data-ladder-delta]'),
      votes: row?.querySelector<HTMLElement>('[data-ladder-votes]'),
    }
  })
  const start = performance.now()
  let order = RANK_IDS.join()
  let lastUpdate = 0

  const tick = () => {
    const now = performance.now()
    if (now - lastUpdate < 90) return
    lastUpdate = now
    const seconds = (now - start) / 1000
    const list = RANK_IDS.map((id) => ({ id, votes: votesAt(id, seconds) })).sort((a, b) => b.votes - a.votes)
    const changed = list.map((item) => item.id).join() !== order
    if (changed) order = list.map((item) => item.id).join()

    let sum = 0
    list.forEach((item, rank) => {
      sum += item.votes
      const figure = figures.get(item.id)
      if (figure) {
        const label = figure.querySelector('[data-fig-votes]')
        const rankLabel = figure.querySelector('[data-fig-rank]')
        if (label) label.textContent = format(item.votes)
        if (rankLabel) rankLabel.textContent = String(rank + 1).padStart(2, '0')
        if (changed) gsap.to(figure, { left: `${(rank + 0.5) * 12.5}%`, duration: 0.7, ease: 'power3.inOut', overwrite: 'auto' })
      }
      const slot = ladder[rank]
      if (!slot) return
      const gained = RANK_IDS.indexOf(item.id) - rank
      if (slot.name) slot.name.textContent = english[item.id]
      if (slot.votes) slot.votes.textContent = format(item.votes)
      if (slot.delta) {
        slot.delta.textContent = gained > 0 ? `▲${gained}` : gained < 0 ? `▼${-gained}` : '-'
        slot.delta.dataset.dir = gained > 0 ? 'up' : gained < 0 ? 'down' : 'flat'
      }
      if (changed && slot.row) gsap.fromTo(slot.row, { xPercent: 12 }, { xPercent: 0, duration: 0.45, ease: 'power3.out' })
    })
    if (total) total.textContent = format(sum)
  }

  gsap.ticker.add(tick)
  const stopChat = startChat(root.querySelector<HTMLElement>('[data-chat]'), mood)
  return () => {
    gsap.ticker.remove(tick)
    stopChat()
  }
}
