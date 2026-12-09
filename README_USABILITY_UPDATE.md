# Usability and audio mix update
Based on the actual application nested inside project-3.zip (project-5/). The outer directory contained only a blank v0 scaffold and is intentionally not exported.
- Audio controls available on all scenes: master 65%, music 85%, effects 45%, mute and reset. Settings persist locally. Independent gain buses avoid changing animation timing.
- Same music source gain in menu and main; ranking, notice, backstage and final vote share continuous playback. Fade at signal interruption; main section repeats only if the user waits longer than the track. Original menu loop and beat timing unchanged.
- Reduced crowd maximum gain and transient impacts; compensated quieter footsteps. No backstage applause; obsolete audio asset removed.
- Mobile touch targets, responsive character navigation and profile scrolling, safe-area-aware audio controls and scrollable vote panels. No character data, CG or timeline changes.
- Source audio credits preserved and updated. Confirm Suno licensing before public distribution.
- Tests: see delivery message. Full Next.js build and real mobile-device integration tests require project dependencies and deployment environment.
