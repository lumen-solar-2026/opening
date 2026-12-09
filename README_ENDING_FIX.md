# Ending / broadcast shutdown fix

Based on the inner `project-4/lumen-solar` source. The outer v0 placeholder project has been excluded so this archive has only one application root.

## Changes
- Start the ending in a layout effect without waiting up to six seconds on fonts/images; archive preloads images and the backstage CG.
- Shorten the archive exit handoff to 540 ms, before the outgoing 750 ms fade finishes.
- Single requestAnimationFrame clock, explicit active scene visibility and non-fading silhouette entrance; no blank background between scenes.
- Keep existing per-artist deck; 120 ending comments sampled without repetition.
- Full-screen Canvas 2D interference, horizontal dropouts, signal loss and CRT-style contraction to black. Voting remains simulated; automatic shutdown also works without submission.
- Keep the existing first 3D stage, title, archive and other assets. No dependency added.

## Run
Extract the ZIP, open the `lumen-solar` project folder, and run `pnpm install --frozen-lockfile` and `pnpm dev` (Node.js 22 recommended). Open the URL printed in the terminal. For v0, import this single project, do not regenerate designs.

## Validation and limits
41 TS/TSX files transpiled without syntax errors. Browser tests exercised the actual compiled ending timeline and component markup/CSS using a standalone harness (React/GSAP integration shim, embedded assets), with WebGL disabled. 86 samples from a single accelerated timeline included all eight ranks and no blank silhouette frame; desktop and mobile layouts tested. Full Next.js dependency install/build, real React integration, Safari, GPU/Three.js and complete typecheck have not been verified. Existing Three.js code and next.config.mjs type-check override are unchanged. The separate HTML preview is a harness, not a deployable replacement for the Next.js app.
