# 0002. Encrypted Session Tokens and a One-Time Step Ledger

- **Date**: 2026-12-15
- **Status**: Accepted

## Context

Answer keys and time limits must be enforced on the server, but the project has no database yet. Adversarial tests showed that a stateless token alone lets a user replay old tokens to re-answer items or probe the final score.

## Decision

Keep session state in an AES-256-GCM sealed token and add a `StepLedger` that lets each (session, step, action) be claimed once, backed by Upstash Redis with `SET NX PX` in production and memory in development.

## Alternatives

| Option | Why not |
|---|---|
| **Full database session store** | More infrastructure than needed before calibration starts |
| **Signed but unencrypted token** | Would expose the answer key to the client |
| **Token only** | Allows replay and score oracles |

## Consequences

- No database is needed to run the test.
- Production needs Redis for complete replay protection; certification (step 4) will also need persistent results.
