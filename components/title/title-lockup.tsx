export function TitleLockup({ onConnect }: { onConnect: () => void }) {
  return (
    <div className="layer pointer-events-none z-30 bottom-[3.2cqw] left-[29cqw] w-[42cqw]" style={{ ['--d' as string]: 0.4 }}>
      <div className="flex flex-col items-center">
        <p
          className="in-fade font-sans font-bold tracking-widest text-bone"
          style={{ fontSize: '0.95cqw', animationDelay: '1.3s' }}
        >
          아이돌 심리 미스터리 어드벤처
        </p>

        <div className="in-slam relative flex flex-col items-center" style={{ animationDelay: '1.05s', rotate: '-5deg' }}>
          <span
            className="font-display leading-none text-lumen"
            style={{ fontSize: '9.5cqw', textShadow: '0.45cqw 0.45cqw 0 var(--ink)', letterSpacing: '-0.1cqw' }}
          >
            LUMEN
          </span>
          <span className="flex items-center leading-none" style={{ marginTop: '-1.2cqw', gap: '0.8cqw' }}>
            <span
              className="bg-bone font-display text-ink"
              style={{ fontSize: '4.2cqw', padding: '0 0.9cqw', rotate: '6deg' }}
            >
              &amp;
            </span>
            <span
              className="font-display text-solar"
              style={{ fontSize: '9.5cqw', textShadow: '-0.45cqw 0.45cqw 0 var(--ink)', letterSpacing: '-0.1cqw' }}
            >
              SOLAR
            </span>
          </span>
          <span
            className="jitter absolute bg-alert font-display text-bone"
            style={{ right: '-3cqw', top: '7.6cqw', fontSize: '1.5cqw', padding: '0.1cqw 0.7cqw', rotate: '-3deg', letterSpacing: '0.15cqw' }}
          >
            EVERYONE IS WATCHING.
          </span>
        </div>

        <button
          type="button"
          onClick={onConnect}
          className="connect-btn group in-rise pointer-events-auto relative mt-[1.6cqw] cursor-pointer bg-bone font-sans font-bold text-ink transition-colors hover:bg-alert hover:text-bone focus-visible:outline-[0.2cqw] focus-visible:outline-offset-[0.4cqw] focus-visible:outline-bone"
          style={{
            fontSize: '1.7cqw',
            padding: '0.75cqw 3.4cqw',
            clipPath: 'polygon(1.2cqw 0, 100% 0, calc(100% - 1.2cqw) 100%, 0 100%)',
            animationDelay: '1.7s',
          }}
        >
          <span className="flex items-center" style={{ gap: '1cqw' }}>
            <span className="blink inline-block rounded-full bg-alert group-hover:bg-bone" style={{ width: '0.8cqw', height: '0.8cqw' }} aria-hidden="true" />
            접속하기
            <span className="font-display tracking-widest opacity-60" style={{ fontSize: '0.9cqw' }} aria-hidden="true">
              ENTER
            </span>
          </span>
        </button>
      </div>
    </div>
  )
}
