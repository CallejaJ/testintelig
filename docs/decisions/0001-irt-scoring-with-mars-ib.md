# 0001. IRT Scoring Anchored on MaRs-IB

- **Date**: 2026-12-15
- **Status**: Accepted

## Context

The test must report an IQ estimate with a margin of error. ICAR cannot be used on a public website because its licence is academic only. MaRs-IB is free for non-commercial use and has published 3PL parameters from 1,501 adults.

## Decision

Score every response with a single EAP estimate under a 3PL model: MaRs-IB items use the published parameters (`b = β/α`), in-house items use `c = 1/options`, `a = 0.8` and a prior difficulty derived from their features until calibration.

## Alternatives

| Option | Why not |
|---|---|
| **ICAR items** | Licence forbids public websites |
| **Raw score to IQ table** | No norms and no error estimate |
| **Maximum likelihood** | Undefined for all-correct or all-wrong patterns |

## Consequences

- The scale is anchored on the MaRs-IB US sample until Spanish norms exist (phase 2).
- Monetising the app requires replacing MaRs-IB with a calibrated in-house bank.
