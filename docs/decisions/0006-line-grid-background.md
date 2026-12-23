# 0006. Line grid background

- **Date**: 2026-12-23
- **Status**: Accepted

## Context

`CallejaJ/project-standard` replaced the shared dot grid with a fine line grid (its decision 0002), first tried in PortDesk. Jorge asked to bring TestIntelig in line with the standard.

## Decision

`body` draws a 32 px grid of 1 px lines in `--grid-line`, which replaces `--grid-dot`. `body::before` lays soft radial patches of `--bg` over it, fixed to the viewport, so the lines fade out and return as the page scrolls. The Open Graph image uses the same grid.

## Alternatives

| Option | Why not |
|---|---|
| **Keep the dot grid** | Drifts from the standard |
| **Scroll listener or Motion `useScroll`** | JavaScript work on every scroll for the same effect |

## Consequences

- `body` is a stacking context (`isolation: isolate`)
- `public/og.png` is rendered from `tools/prompts/og-image.html` at 1200×630
