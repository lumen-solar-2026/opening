import { DEFAULT_COMMENTS, PHASE_COMMENTS, type Phase, type Who } from './comments'

function Row({ list, listKey }: { list: string[]; listKey: string }) {
  const items = [...list, ...list]
  return (
    <div data-marquee className="marquee flex w-max items-center">
      {items.map((c, i) => {
        const [user, ...rest] = c.split(' ')
        return (
          <span
            key={`${listKey}-${i}`}
            className="swap-in flex items-center whitespace-nowrap"
            style={{ gap: '0.8cqw', paddingInline: '1.4cqw', animationDelay: `${(i % 5) * 0.05}s` }}
          >
            <span className="font-bold opacity-60">{user}</span>
            <span>{rest.join(' ')}</span>
            <span className="text-alert" aria-hidden="true">
              ◆
            </span>
          </span>
        )
      })}
    </div>
  )
}

export function CommentBand({ focus, phase }: { focus: Who | null; phase: Phase | null }) {
  const list = focus && phase !== null ? PHASE_COMMENTS[focus][phase] : DEFAULT_COMMENTS
  const listKey = focus && phase !== null ? `${focus}-${phase}` : 'default'

  return (
    <div className="layer inset-0 z-20 overflow-hidden" style={{ ['--d' as string]: 0.25 }} aria-hidden="true">
      <div
        className="ribbon-bone in-fade absolute left-[-10cqw] w-[120cqw] bg-bone text-ink"
        style={{ top: '27cqw', rotate: '-5deg', fontSize: 'max(1.1cqw, 11px)', paddingBlock: '0.55cqw', animationDelay: '1s' }}
      >
        <Row list={list} listKey={listKey} />
      </div>
      <div
        className="ribbon-ink in-fade absolute left-[-10cqw] w-[120cqw] bg-ink font-display text-bone"
        style={{
          top: '30.2cqw',
          rotate: '-5deg',
          fontSize: '1.6cqw',
          paddingBlock: '0.25cqw',
          letterSpacing: '0.3cqw',
          animationDelay: '1.1s',
        }}
      >
        <div data-marquee className="marquee-rev flex w-max whitespace-nowrap">
          {Array.from({ length: 16 }).map((_, i) => (
            <span key={i} style={{ paddingInline: '1.2cqw' }}>
              EVERYONE IS WATCHING <span className="text-alert">/</span>{' '}
              <span className="font-sans font-bold tracking-normal">모두가 보고 있다</span>{' '}
              <span className="text-alert">/</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
