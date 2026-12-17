# 0004. One body text size for legends, lists and notices

- **Date**: 2026-12-17
- **Status**: Accepted

## Context

The landing screen showed three body sizes in a row: the page legend at 13 px, the "Antes de empezar" list at the browser default 16 px with 1.7 leading, and the disclaimer at 12.5 px. On a phone the list looked oversized next to the other two.

## Decision

Add two tokens, `--text-body: 14px` and `--leading-body: 1.6`, and use them for `.header-legend`, `.check-list`, `.alert` and the consent label. Headings keep their own sizes; `.small` stays for secondary notes.

## Alternatives

| Option | Why not |
|---|---|
| **Fix each block by hand** | The three would drift apart again on the next change |
| **Raise everything to 16 px** | Pushes the start button below the fold on phones |

## Consequences

- Body copy reads as one scale across the landing, result and error screens
- Any new notice or list should use the tokens instead of a fixed size
