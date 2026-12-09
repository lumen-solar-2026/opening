# Audio and backstage update

Based on project-5-backstage-audio-fix.zip. Original route and visual timelines retained: title → 3D stage entrance → artist archive → ranking → notice → backstage → vote → signal.

- Original BGM is retained as a backup asset; new music uses `public/audio/survival-stage.mp3`.
- Menu loop candidate 6.32–22.44 seconds of Survival Stage, playback rate 1.0075 to align an approximately 16.12-second eight-bar section with a 16-second visual grid. The exact musical boundary is an estimate based on waveform onset analysis, not a verified seamless musical edit.
- Archive button waits for a bar boundary, accounting for existing 540ms visual exit; ranking starts at 22.44s on the same decoded track. Existing 4-second character scenes remain unchanged.
- Crowd and five-step sequence added. Existing stage timeline mixes crowd from muffled to open and fades walking layers. As of the usability update, backstage applause is removed; music continues through the notice, backstage and vote.
- Only backstage CG uses split-tone SVG color mapping. Original image and pan remain intact.
- See AUDIO_CREDITS.md and archive credits link. Public/commercial rights for Suno should be verified before publication.
