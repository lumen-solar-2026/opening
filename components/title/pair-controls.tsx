import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'

export function PairControls({ playing, onStep, onToggle }: {
  playing: boolean
  onStep: (direction: -1 | 1) => void
  onToggle: () => void
}) {
  const PlaybackIcon = playing ? Pause : Play
  return (
    <div role="group" aria-label="캐릭터 조합 전환" className="pair-controls pointer-events-none absolute inset-0 z-[41]">
      <button className="pair-control pair-playback" type="button" aria-label={playing ? '자동 순환과 움직임 일시정지' : '자동 순환과 움직임 재생'} onClick={onToggle}>
        <PlaybackIcon aria-hidden="true" />
      </button>
      <button className="pair-control pair-prev" type="button" aria-label="이전 캐릭터 조합" aria-keyshortcuts="ArrowLeft" onClick={() => onStep(-1)}>
        <ChevronLeft aria-hidden="true" />
      </button>
      <button className="pair-control pair-next" type="button" aria-label="다음 캐릭터 조합" aria-keyshortcuts="ArrowRight" onClick={() => onStep(1)}>
        <ChevronRight aria-hidden="true" />
      </button>
    </div>
  )
}
