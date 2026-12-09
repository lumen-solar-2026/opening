const MAIN_LINES = ['당신의 아이돌에게', '투표하세요!']
const SUB = 'VOTE FOR YOUR IDOL!'

function Chars({ text, className }: { text: string; className?: string }) {
  return Array.from(text).map((ch, i) => (
    <span key={i} className={className} data-char>
      {ch === ' ' ? '\u00a0' : ch}
    </span>
  ))
}

const IDOL = '아이돌'

/** Same characters as Chars, with the word 아이돌 wrapped so the ending can glitch only that word. */
function GlitchChars({ text }: { text: string }) {
  const [before, after] = text.split(IDOL)
  return (
    <>
      <Chars text={before} className="vote-char" />
      <span className="vote-idol" data-idol data-text={IDOL}>
        <Chars text={IDOL} className="vote-char" />
        {Array.from({ length: 7 }, (_, index) => <span key={`slice-${index}`} className="vote-idol-slice" data-idol-slice style={{ clipPath: `inset(${index * 100 / 7}% 0 ${100 - (index + 1) * 100 / 7}% 0)` }} aria-hidden="true">{IDOL}</span>)}
        {Array.from({ length: 10 }, (_, index) => <i key={`pixel-${index}`} className="vote-idol-particle" data-idol-particle style={{ left: `${10 + index * 8}%`, top: `${15 + (index * 17) % 70}%` }} aria-hidden="true" />)}
      </span>
      <Chars text={after} className="vote-char" />
    </>
  )
}

/** Static markup only; StageEntry's GSAP timeline animates every [data-*] layer. */
export function VoteTitle({ idolGlitch = false }: { idolGlitch?: boolean }) {
  return (
    <div className="vote-title pointer-events-none absolute inset-0 z-20 overflow-hidden" data-vote aria-hidden="true">
      <div className="vote-depth absolute inset-0" data-depth="back">
        <p className="vote-echo font-display" data-echo>
          VOTE
        </p>
      </div>

      <div className="vote-band absolute inset-0" data-depth="mid">
        <span className="vote-panel vote-panel-lumen" data-panel="lumen" />
        <span className="vote-panel vote-panel-solar" data-panel="solar" />
        <span className="vote-rule" data-rule />
      </div>

      <div className="vote-copy absolute inset-0 flex flex-col justify-center" data-depth="front">
        <p className="vote-kicker flex items-center font-display tracking-widest" data-kicker>
          <span className="vote-dot rounded-full bg-alert" />
          LIVE VOTE · ON AIR
        </p>
        <h2 className="vote-main font-sans font-bold">
          {MAIN_LINES.map((line, index) => (
            <span key={line} className="vote-line">
              <span className="vote-line-inner" data-main>
                {idolGlitch && index === 0 ? <GlitchChars text={line} /> : <Chars text={line} className="vote-char" />}
              </span>
            </span>
          ))}
        </h2>
        <p className="vote-sub font-display">
          <span className="vote-line">
            <span className="vote-line-inner" data-sub>
              <Chars text={SUB} className="vote-char" />
            </span>
          </span>
        </p>
      </div>
    </div>
  )
}

export const VOTE_LABEL = `${MAIN_LINES.join(' ')} ${SUB}`
