import { BackgroundPanels } from './background-panels'
import { Characters } from './characters'
import { CommentBand } from './comment-band'
import { InvasionLayer } from './invasion-layer'
import { SnsPrints } from './sns-prints'
import { TitleLockup } from './title-lockup'
import type { Phase, Who } from './comments'
import type { CastId, TitlePair } from './cast'

export type SceneProps = {
  pair: TitlePair
  focus: CastId | null
  locked: CastId | null
  phase: Phase | null
  elapsed: number
  lastFocus: CastId
  onHover: (who: CastId | null) => void
  onToggle: (who: CastId) => void
  onConnect: () => void
}

function hasPersonalFeed(id: CastId | null): id is Who {
  return id === 'jun' || id === 'lyn'
}

export function Scene({ pair, focus, locked, phase, elapsed, lastFocus, onHover, onToggle, onConnect }: SceneProps) {
  const feed = hasPersonalFeed(focus) ? focus : null
  const invasion = focus ?? lastFocus
  return (
    <>
      <BackgroundPanels />
      <SnsPrints pair={pair} />
      <CommentBand focus={feed} phase={phase} />
      <Characters pair={pair} onHover={onHover} onToggle={onToggle} locked={locked} />
      <TitleLockup onConnect={onConnect} />
      {hasPersonalFeed(invasion) && <InvasionLayer who={invasion} active={feed !== null} elapsed={elapsed} />}
    </>
  )
}
