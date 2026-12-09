'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import type { StageAudio } from '@/components/stage-entry/audio-engine'
import { EndingFinale, EndingSejun } from './ending-finale'
import { EndingShadow } from './ending-shadow'
import { buildEndingTimeline } from './ending-timeline'
import './ranking-cinematic.css'
import './ending-shadow.css'

/**
 * Ending sequence. Everything here is DOM, SVG and Canvas 2D: the 3D stage-entry
 * scene owns the only WebGL context in the app and is never mounted alongside this.
 */
export function RankingCinematic({ audio, onComplete }: { audio?: StageAudio | null; onComplete?: () => void }) {
  const root = useRef<HTMLElement>(null)
  const complete = useRef(onComplete)
  const timeline = useRef<ReturnType<typeof buildEndingTimeline> | null>(null)
  const [voteState, setVoteState] = useState<'closed' | 'open' | 'signal'>('closed')
  complete.current = onComplete

  useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    // Do not block the first painted frame on image/font loading.
    audio?.startEndingMusic()
    const built = buildEndingTimeline(el, setVoteState, (phase) => {
      if (phase === 'signal') { audio?.stopEndingMusic(0.45); audio?.signalBreak() }
      if (phase === 'ended') audio?.resetLayers()
    }, () => complete.current?.(), () => audio?.mainMusicElapsed() ?? null)
    timeline.current = built
    return () => { built.kill(); timeline.current = null; audio?.resetLayers() }
  }, [audio])

  return (
    <main ref={root} className="ranking-cinematic font-sans" aria-label="실시간 인기 투표 시네마틱">
      <EndingSejun />
      <EndingShadow />
      <EndingFinale active={voteState !== 'closed'} damaged={voteState === 'signal'} onConfirm={() => audio?.voteClick()} onSubmit={() => timeline.current?.signal()} />
      <div className="ranking-scanlines" aria-hidden="true" />
    </main>
  )
}
