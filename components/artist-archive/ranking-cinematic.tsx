'use client'

import { useLayoutEffect, useRef } from 'react'
import type { StageAudio } from '@/components/stage-entry/audio-engine'
import { EndingFinale } from './ending-finale'
import { EndingShadow } from './ending-shadow'
import { buildEndingTimeline } from './ending-timeline'
import './ranking-cinematic.css'
import './ending-shadow.css'
import './comment-overload.css'

export function RankingCinematic({ audio, onComplete }: { audio?: StageAudio | null; onComplete?: () => void }) {
  const root = useRef<HTMLElement>(null)
  const complete = useRef(onComplete)
  complete.current = onComplete

  useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    audio?.startEndingMusic()
    const built = buildEndingTimeline(el, (phase) => {
      if (phase === 'shutdown') { audio?.stopEndingMusic(0.025); audio?.resetLayers() }
      if (phase === 'ended') audio?.resetLayers()
    }, () => complete.current?.(), () => audio?.mainMusicElapsed() ?? null, (cue) => {
      if (cue === 'comment') audio?.voteClick()
    }, (progress) => audio?.setEndingErosion(progress))
    return () => { built.kill(); audio?.resetLayers() }
  }, [audio])

  return (
    <main ref={root} className="ranking-cinematic font-sans" aria-label="순위 발표와 방송 종료 시네마틱">
      <EndingShadow />
      <EndingFinale />
      <div className="ranking-scanlines" aria-hidden="true" />
    </main>
  )
}
