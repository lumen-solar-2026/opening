export type StageComment = {
  user: string
  text: string
  side: 'l' | 'r'
  /** Vertical anchor, % of the frame. */
  top: number
  /** Foreground layer is larger and sharper; background is slightly smaller. */
  depth: 'near' | 'far'
  tone: 'lumen' | 'solar'
  /** Timeline second at which the comment starts entering. */
  at: number
}

/** Visible time per comment: 0.6 in + 3.0 hold + 0.6 out. At most three overlap. */
export const COMMENT_IN = 0.6
export const COMMENT_HOLD = 3
export const COMMENT_OUT = 0.6

export const STAGE_COMMENTS: StageComment[] = [
  { at: 3.0, side: 'l', top: 24, depth: 'near', tone: 'lumen', user: 'lumen_ray', text: '드디어 시작한다' },
  { at: 4.7, side: 'r', top: 58, depth: 'far', tone: 'solar', user: 'solar.kk', text: '오늘 무대 진짜 기대됨' },
  { at: 6.4, side: 'l', top: 64, depth: 'near', tone: 'lumen', user: 'junjun', text: '권준 오늘도 레전드 찍자' },
  { at: 8.1, side: 'r', top: 22, depth: 'near', tone: 'solar', user: 'liv.cam', text: '리브 직캠 기다리는 중' },
  { at: 9.8, side: 'l', top: 40, depth: 'far', tone: 'solar', user: 'eden_fit', text: '이든 오늘 착장 미쳤다' },
  { at: 11.5, side: 'r', top: 66, depth: 'near', tone: 'lumen', user: 'lyn_lyn', text: '린 보고 싶었어ㅠㅠ' },
  { at: 13.2, side: 'l', top: 26, depth: 'near', tone: 'solar', user: 'both_ok', text: '둘 다 너무 기대된다' },
]

/**
 * 2D broadcast chat overlay. It is deliberately outside the 3D scene so the comments drift on
 * their own path while the camera moves; StageEntry's GSAP timeline animates every [data-comment].
 */
export function CommentLayer() {
  return (
    <div className="stage-comments pointer-events-none absolute inset-0 z-[15] overflow-hidden" aria-hidden="true">
      {STAGE_COMMENTS.map((c, i) => (
        <div
          key={c.user}
          data-comment={i}
          className={`stage-comment stage-comment-${c.side} stage-comment-${c.depth}`}
          style={{ top: `${c.top}%`, opacity: 0 }}
          data-tone={c.tone}
        >
          <span className="stage-comment-tag font-display tracking-widest">LIVE CHAT</span>
          <span className="stage-comment-body">
            <span className="stage-comment-user font-display tracking-wider">@{c.user}</span>
            <span className="stage-comment-text font-sans">{c.text}</span>
          </span>
        </div>
      ))}
    </div>
  )
}
