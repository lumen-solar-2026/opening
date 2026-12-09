export function BackgroundPanels() {
  return (
    <div className="layer inset-0 z-0" style={{ ['--d' as string]: -0.35, scale: '1.04' }} aria-hidden="true">
      <div
        className="halftone-lumen in-wipe-l absolute inset-0"
        style={{ clipPath: 'polygon(0 0, 56% 0, 41% 100%, 0 100%)', animationDelay: '0.05s' }}
      />
      <div
        className="halftone-solar in-wipe-r absolute inset-0"
        style={{ clipPath: 'polygon(60% 0, 100% 0, 100% 100%, 45% 100%)', animationDelay: '0.15s' }}
      />
      {/* the fracture between the two groups */}
      <div
        className="in-fade absolute inset-0 bg-bone"
        style={{ clipPath: 'polygon(56% 0, 60% 0, 45% 100%, 41% 100%)', animationDelay: '0.6s' }}
      />

      <div
        className="layer font-display outline-text-lumen in-fade left-[-1cqw] top-[-4cqw] select-none leading-none"
        style={{ fontSize: '22cqw', ['--d' as string]: -0.6, animationDelay: '0.4s' }}
      >
        LUMEN
      </div>
      <div
        className="layer font-display outline-text-solar in-fade right-[-1cqw] bottom-[-4cqw] select-none leading-none"
        style={{ fontSize: '22cqw', ['--d' as string]: -0.6, animationDelay: '0.5s' }}
      >
        SOLAR
      </div>
    </div>
  )
}
