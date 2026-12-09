'use client'

import { useEffect, useRef } from 'react'

export function ConnectedReveal({ ready, onClose }: { ready: boolean; onClose: () => void }) {
  const backRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (ready) backRef.current?.focus()
  }, [ready])

  return (
    <div
      role="dialog"
      aria-modal={ready}
      aria-label="접속 완료"
      className="connected absolute inset-0 z-[5] flex flex-col items-center justify-center font-sans text-bone"
      style={{ gap: '1.3cqw' }}
    >
      <p className="connected-kicker flex items-center font-display tracking-widest" style={{ fontSize: 'max(1.1cqw, 11px)', gap: '0.6cqw' }}>
        <span className="blink inline-block rounded-full bg-alert" style={{ width: '0.8cqw', height: '0.8cqw' }} aria-hidden="true" />
        LIVE · CAM 01 / CAM 02
      </p>
      <p className="connected-word font-display leading-none" style={{ fontSize: '13cqw', rotate: '-5deg' }} aria-live="polite">
        CONNECTED
      </p>
      <p className="connected-line text-balance text-center font-bold leading-relaxed" style={{ fontSize: 'max(1.9cqw, 14px)' }}>
        연결되었습니다.
        <br />
        지금부터, 당신도 지켜보는 쪽입니다.
      </p>
      <p className="connected-line opacity-70" style={{ fontSize: 'max(0.85cqw, 10px)', animationDelay: '1.1s' }}>
        본편은 준비 중입니다. 이 화면은 타이틀 프로토타입입니다.
      </p>
      <button
        ref={backRef}
        type="button"
        onClick={onClose}
        disabled={!ready}
        className="connected-line cursor-pointer border-bone font-bold transition-colors hover:bg-bone hover:text-ink focus-visible:outline-[0.2cqw] focus-visible:outline-offset-[0.3cqw] focus-visible:outline-bone"
        style={{ borderWidth: '0.15cqw', fontSize: 'max(1.1cqw, 12px)', padding: '0.5cqw 2.4cqw', animationDelay: '1.25s' }}
      >
        타이틀로 돌아가기
      </button>
    </div>
  )
}
