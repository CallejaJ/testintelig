# 0005. Desktop frame matches port-desk

- **Date**: 2026-12-20
- **Status**: Accepted

## Context

The page frame used a 1600 px content width with a fluid `clamp(40px, 8vw, 160px)` gutter, wider than the standard. Jorge asked for the same side spacing as `CallejaJ/port-desk` on desktop, which uses a 1280 px frame with 64 px side padding.

## Decision

From 901 px up, set `--gutter: 64px` and `--content-max: 1152px` (1280 − 2 × 64), so header, intro, main and footer sit in the same frame as port-desk. Below 901 px the fluid gutter stays, and 16 px under 640 px.

## Alternatives

| Option | Why not |
|---|---|
| **Copy port-desk's 32 px gutter under 900 px too** | Jorge asked for desktop only |
| **Keep 1600 px content with a 64 px gutter** | Lines and panels would still run much wider than port-desk |

## Consequences

- Both projects share one desktop frame; changes to port-desk's frame should be mirrored here
- Content width is driven by `--content-max`, so no component may hard-code 1600 px
