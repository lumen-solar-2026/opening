/** Both scene hosts have fixed, viewport-controlled CSS dimensions. Do not observe
 * the canvas itself: renderer buffer changes must never feed back into layout. */
export function watchViewportSize(host: HTMLElement, onSize: (width: number, height: number) => void) {
  let frame = 0
  let width = 0
  let height = 0
  let disposed = false
  const measure = () => {
    frame = 0
    if (disposed) return
    const w = host.clientWidth
    const h = host.clientHeight
    if (w < 1 || h < 1 || (w === width && h === height)) return
    width = w
    height = h
    onSize(w, h)
  }
  const schedule = () => {
    if (!disposed && !frame) frame = requestAnimationFrame(measure)
  }
  const viewport = window.visualViewport
  window.addEventListener('resize', schedule)
  window.addEventListener('orientationchange', schedule)
  document.addEventListener('fullscreenchange', schedule)
  viewport?.addEventListener('resize', schedule)
  measure()
  return () => {
    disposed = true
    cancelAnimationFrame(frame)
    window.removeEventListener('resize', schedule)
    window.removeEventListener('orientationchange', schedule)
    document.removeEventListener('fullscreenchange', schedule)
    viewport?.removeEventListener('resize', schedule)
  }
}
