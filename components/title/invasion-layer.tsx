import { INVASION, INVASION_SLOTS, type Who } from './comments'

export function InvasionLayer({ who, active, elapsed }: { who: Who; active: boolean; elapsed: number }) {
  const mirrored = who === 'lyn'
  return (
    <div className="layer pointer-events-none inset-0 z-[32]" style={{ ['--d' as string]: 1.1 }} aria-hidden="true">
      {INVASION[who].map((c, i) => {
        const slot = INVASION_SLOTS[i]
        const [user, ...rest] = c.text.split(' ')
        return (
          <div
            key={`${who}-${i}`}
            className="inv-strip absolute flex items-center whitespace-nowrap font-sans"
            data-tone={c.tone}
            data-on={active && elapsed >= c.at}
            style={{
              top: `${slot.y}cqw`,
              ...(mirrored ? { right: `${slot.x}cqw` } : { left: `${slot.x}cqw` }),
              rotate: `${mirrored ? -slot.r : slot.r}deg`,
              transitionDelay: active ? '0s' : `${(i % 4) * 0.04}s`,
            }}
          >
            <span className="inv-dot" />
            <span className="font-bold opacity-70">{user}</span>
            <span>{rest.join(' ')}</span>
          </div>
        )
      })}
    </div>
  )
}
