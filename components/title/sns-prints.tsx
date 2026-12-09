import Image from 'next/image'
import { CAST, castAsset, type CastId, type TitlePair } from './cast'

function Print({ id, className, rotate, depth, delay }: {
  id: CastId
  className: string
  rotate: number
  depth: number
  delay: string
}) {
  const { name, tone: accent } = CAST[id]
  const label = `@${id.toUpperCase()}_OFFICIAL${id === 'jun' ? ' · 2일 전' : id === 'lyn' ? ' · 1일 전' : ''}`
  return (
    <figure data-tone={accent} className={`layer print ${className}`} style={{ ['--d' as string]: depth }}>
      <div className="in-rise" style={{ animationDelay: delay }}>
        <div className="print-body relative" style={{ ['--r' as string]: `${rotate}deg` }}>
          <div
            className={`relative bg-bone ${accent === 'lumen' ? 'shadow-[0.6cqw_0.6cqw_0_var(--lumen)]' : 'shadow-[-0.6cqw_0.6cqw_0_var(--solar)]'}`}
            style={{ padding: '0.45cqw' }}
          >
            <div className="relative overflow-hidden" style={{ width: '100%', aspectRatio: '1 / 1.04' }}>
              <Image key={id} src={castAsset(id, 'sns')} alt={`${name} 공식 SNS 계정 화면 캡처`} fill unoptimized className="object-contain" />
              <div className="pointer-events-none absolute inset-0 border-[0.15cqw] border-dashed border-alert/70" />
            </div>
            <figcaption
              className="flex items-center justify-between font-sans font-bold text-ink"
              style={{ fontSize: 'max(0.75cqw, 9px)', paddingTop: '0.35cqw' }}
            >
              <span className="truncate" title={label}>{label}</span>
              <span className="shrink-0 whitespace-nowrap text-alert">● 캡처됨</span>
            </figcaption>
          </div>
          <div
            className="absolute bg-bone/70"
            style={{ top: '-0.8cqw', left: '38%', width: '5cqw', height: '1.6cqw', rotate: '-4deg' }}
            aria-hidden="true"
          />
        </div>
      </div>
    </figure>
  )
}

export function SnsPrints({ pair }: { pair: TitlePair }) {
  return (
    <div className="sns-layer absolute inset-0 z-10">
      <Print id={pair[0]} className="left-[31cqw] top-[3.5cqw] w-[17cqw]" rotate={-7} depth={0.8} delay="0.7s" />
      <Print id={pair[1]} className="left-[52cqw] top-[6cqw] w-[16cqw]" rotate={6} depth={1} delay="0.85s" />
    </div>
  )
}
