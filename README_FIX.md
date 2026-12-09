# LUMEN & SOLAR — Resize / renderer repair

This copy is based on the uploaded project-2.zip, not an earlier version.

## Run locally

Use Node.js 22+ and the package manager version specified in package.json. From this folder:

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open http://localhost:3000 in Chrome or Safari. The project still uses Next.js, GSAP, React Three Fiber and Three.js; it is not a standalone HTML file. The original Google font build setup and dependencies are unchanged.

## What changed

- StageEntry: preserve original 3D geometry, camera and timeline; replace the automatic Canvas measurement wrapper with an explicit React Three Fiber root sized from a fixed viewport host. A fresh canvas is used per mount.
- EndingVenue: size the pixel buffer from its fixed parent on viewport resize; no ResizeObserver. Updates are coalesced with requestAnimationFrame and skipped when dimensions are unchanged.
- Context loss: allow restoration; use the existing Canvas 2D venue as a fallback if the 3D context cannot initialize or recover. The fallback retains the original short fallback timeline, not the full 3D walk.
- Ending startup: do not show future layers while preloading, and cap preload waiting at six seconds.
- No new dependencies, no art replacement, no changes to artist data, original title/archives, or ending timeline.

## Verification

- TypeScript syntax transpilation: 40 .ts/.tsx files, zero syntax diagnostics (not full type checking).
- Isolated Canvas 2D browser test with real Chromium and stubbed React/GSAP scheduling: initial render, desktop/portrait/landscape resizing, return to desktop, cleanup; no reported browser errors.
- Full Next.js build and real Three.js/R3F rendering are NOT verified: the package registry was unreachable from the repair environment. Test the actual project in your browser before publishing.

If the full app still fails, capture the browser console and note whether it happens before Connect, during the first stage, in the archive, or at the ending. The preview host itself can also raise ResizeObserver errors; those cannot be repaired inside the exported project.
