# 0003. Spanish-Only Interface

- **Date**: 2026-12-15
- **Status**: Accepted

## Context

The standard asks for ES and EN interfaces. This test targets Spanish-speaking adults: the verbal block is written in Spanish, letter series use the Spanish alphabet and the planned norms come from a Spanish-speaking sample.

## Decision

Ship the interface in Spanish only, with all strings in `lib/strings.ts`, and no language toggle.

## Alternatives

| Option | Why not |
|---|---|
| **ES and EN UI** | An English UI with a Spanish verbal block would mislead English speakers about the score |
| **Separate EN test** | Needs an English verbal bank and its own calibration |

## Consequences

- No `LanguageProvider` or toggle in the header.
- Adding English later means a translated verbal bank and separate norms, not only UI strings.
