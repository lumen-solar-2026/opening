import Image from 'next/image'
import { CAST, castAsset, type CastId, type TitlePair } from './cast'

function FocusBox({ label, tone, delay }: { label: string; tone: 'lumen' | 'solar'; delay: string }) {
  const color = tone === 'lumen' ? 'var(--lumen)' : 'var(--solar)'
  return (
    <div className="in-focus absolute inset-0" style={{ animationDelay: delay }}>
      <div className="focus-frame absolute">
        {(['tl', 'tr', 'bl', 'br'] as const).map((c) => (
          <span
            key={c}
            className="absolute"
            style={{
              width: '1.4cqw',
              height: '1.4cqw',
              borderColor: color,
              borderStyle: 'solid',
              borderWidth: 0,
              ...(c.includes('t') ? { top: 0, borderTopWidth: '0.2cqw' } : { bottom: 0, borderBottomWidth: '0.2cqw' }),
              ...(c.includes('l') ? { left: 0, borderLeftWidth: '0.2cqw' } : { right: 0, borderRightWidth: '0.2cqw' }),
            }}
          />
        ))}
        <span
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
          style={{ width: '0.9cqw', height: '0.9cqw', border: `0.12cqw solid ${color}` }}
        />
        <div
          className="cam-label absolute left-0 flex items-stretch whitespace-nowrap font-display tracking-widest"
          style={{ top: '100%', marginTop: '0.5cqw', fontSize: 'max(0.95cqw, 10px)', lineHeight: 1.3 }}
        >
          <span className="text-ink" style={{ background: color, padding: '0.2cqw 0.6cqw' }}>
            {label}
          </span>
          <span
            className="focus-sub flex items-center bg-ink"
            style={{ color, padding: '0.2cqw 0.6cqw', gap: '0.4cqw', border: `0.1cqw solid ${color}` }}
          >
            <span className="blink inline-block rounded-full bg-alert" style={{ width: '0.5cqw', height: '0.5cqw' }} />
            IN FOCUS
          </span>
        </div>
      </div>
    </div>
  )
}

type CharacterProps = {
  pair: TitlePair
  onHover: (who: CastId | null) => void
  onToggle: (who: CastId) => void
  locked: CastId | null
}

export function Characters({ pair, onHover, onToggle, locked }: CharacterProps) {
  return (
    <div className="pointer-events-none absolute inset-0 z-30">
      {pair.map((id, index) => {
        const { name, tone, imageSize, placement, face } = CAST[id]
        const [left, top, width] = placement
        const [faceLeft, faceTop, faceWidth, faceHeight] = face
        return (
          <div
            key={tone}
            data-cast={id}
            data-tone={tone}
            className="layer char"
            style={{ left: `${left}cqw`, top: `${top}cqw`, ['--d' as string]: index === 0 ? 1.05 : 0.85 }}
          >
            <div className="char-body relative" style={{ width: `${width}cqw`, aspectRatio: imageSize.join(' / ') }}>
              <div className={`backlight-${tone} pointer-events-none absolute`} style={{ inset: '-6% -45% 30% -45%' }} aria-hidden="true" />
              <Image
                key={id}
                src={castAsset(id, 'standing')}
                alt={`${tone.toUpperCase()} ${name} 스탠딩`}
                fill
                unoptimized
                loading="eager"
                className={`portrait-settle cut-shadow-${tone} object-contain object-top`}
              />
              <div className="idle-focus absolute" style={{ left: `${faceLeft}%`, top: `${faceTop}%`, width: `${faceWidth}%`, height: `${faceHeight}%` }}>
                <FocusBox label={index === 0 ? 'CAM 01' : 'CAM 02'} tone={tone} delay={index === 0 ? '1.6s' : '1.8s'} />
              </div>
              <button
                type="button"
                aria-pressed={locked === id}
                aria-label={`${name}에게 카메라 초점 고정`}
                onPointerEnter={(e) => e.pointerType === 'mouse' && onHover(id)}
                onPointerLeave={(e) => e.pointerType === 'mouse' && onHover(null)}
                onFocus={(e) => e.currentTarget.matches(':focus-visible') && onHover(id)}
                onBlur={() => onHover(null)}
                onClick={() => onToggle(id)}
                className="char-hit pointer-events-auto absolute cursor-crosshair outline-none"
                style={{ left: '14%', right: '14%', top: 0, bottom: '6%' }}
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}
