# TestIntelig

<div align="left">
  <img src="https://img.shields.io/badge/Next.js-16.5-000000?style=for-the-badge&logo=nextdotjs" alt="Next.js" />
  <img src="https://img.shields.io/badge/React-19.3-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Motion-12-FFF312?style=for-the-badge&logo=framer&logoColor=black" alt="Motion" />
  <img src="https://img.shields.io/badge/Jest-30-C21325?style=for-the-badge&logo=jest&logoColor=white" alt="Jest" />
  <img src="https://img.shields.io/badge/Upstash_Redis-REST-00E9A3?style=for-the-badge&logo=upstash&logoColor=black" alt="Upstash Redis" />
  <img src="https://img.shields.io/badge/IRT-3PL_EAP-0F766E?style=for-the-badge" alt="IRT 3PL EAP" />
  <img src="https://img.shields.io/badge/Vercel-Hosting-000000?style=for-the-badge&logo=vercel" alt="Vercel" />
</div>

<p align="left">
  <i>Free, non-profit online reasoning test for Spanish-speaking adults that estimates IQ with item response theory and a 90 % confidence interval.</i>
</p>

## Test Blocks

The test has **40 scored items** in about 25 minutes, split into four blocks. Each block opens with **2 practice items** that give feedback and do not count. Time limits are enforced on the server.

| Block | Scored items | Time per item | Item source | Selection |
| --- | --- | --- | --- | --- |
| **Matrices** | 15 | 30 s | MaRs-IB bank with published 3PL parameters | Adaptive, maximum information |
| **Number and letter series** | 10 | 60 s | In-house generator, 5 difficulty levels | Fixed level ramp |
| **3D rotation** | 8 | 45 s | In-house cube-figure generator | Fixed level ramp |
| **Verbal reasoning** | 7 | 45 s | In-house Spanish bank of 34 items | Fixed level ramp |

## Scoring Model

Every response is scored with the **three-parameter logistic model** (3PL). Ability θ is estimated with **EAP** over a 201-point grid from −5 to 5 with a standard normal prior. In-house items use provisional parameters until a calibration phase replaces them.

| Quantity | Formula | Notes |
| --- | --- | --- |
| **Probability correct** | `c + (1 − c) / (1 + e^(−a(θ − b)))` | MaRs-IB difficulty is `b = β / α` from the original parameterization |
| **Estimated IQ** | `100 + 15θ` | Clamped to 55–145 |
| **90 % interval** | `IQ ± 1.645 · 15 · SE` | `SE` is the posterior standard deviation |
| **Percentile** | `Φ(θ)` | Standard normal CDF |

## Result Quality

The result reports whether the session is **certifiable**. The checks below exist so that a future on-chain certificate only covers sessions that reflect real effort.

| Check | Threshold | Effect |
| --- | --- | --- |
| **Rapid guess** | Answer in under 2 s | Flagged per item |
| **Rapid-guess ratio** | More than 20 % of scored items | Session not certifiable |
| **Timeout** | Limit plus 4 s network grace, measured on the server | Item counts as wrong |
| **Session lifetime** | 2 hours | Expired sessions serve no more items |

## Session Security

There is no database. Session state travels with each request, sealed with **AES-256-GCM** and a purpose-bound associated data string, so the client never sees answer keys or item parameters. MaRs-IB images in `public/m/` have opaque names, and the bank that maps them to keys lives only in `lib/server/data/`.

| Threat | Defense |
| --- | --- |
| **Token tampering** | GCM authentication rejects any changed byte |
| **Token reuse** | `StepLedger` claims each (session, step, action) once with Redis `SET NX PX` |
| **Result as oracle** | The last answer can be submitted only once, so options cannot be probed |
| **Inflated response time** | Response time is clamped to the server clock |
| **Answer-position guessing** | Options are shuffled per session with a seeded PRNG |
| **Ledger outage** | `UpstashLedger` fails closed when Redis errors |

## Item Generators

Generated items are deterministic: a `mulberry32` PRNG seeded from the session and step reproduces any item exactly, which keeps state small and makes every item auditable.

- **Series** (`lib/items/series.ts`): 18 number and letter rules (arithmetic, geometric, growing differences, alternating, Fibonacci, interleaved and squares; letters use the Spanish alphabet with Ñ) with 6 options; tests check that no simple alternative rule leads to a distractor.
- **3D rotation** (`lib/items/rotation.ts`): figures built from cubes, rotated with one of the 24 cube rotations; distractors are mirror images or one-cube perturbations, every cube must stay visible and all figures in an item share one scale.
- **Verbal** (`lib/items/verbal-bank.ts`): analogies, odd-one-out, word relations and syllogisms written in Spanish, with 5 shuffled options.

## Result Commitment

When the test ends the server computes `commitment = SHA-256(canonicalJSON(claim) | salt)`. Only the person keeps the salt, and only the hash would ever go on-chain. The `Attestor` port in `lib/attestation/attestor.ts` is where an attestation adapter will plug in; today it is `DisabledAttestor`, and the server also returns a sealed `resultToken` to prove later that it issued that result.

## System Architecture

| Component | Role |
| --- | --- |
| **Pages** (`app/page.tsx`, `app/test`, `app/metodo`) | Landing page, the test itself, and the method and licence page |
| **API routes** (`app/api/test/{start,next,answer}`) | POST-only, no-store endpoints that start a session, serve the next item and score an answer |
| **Test service** (`lib/server/test-service.ts`) | Use cases that unseal state, claim the step in the ledger, run the engine and seal the new state |
| **Assessment engine** (`lib/assessment/`) | Test plan, session state machine, timing rules and result computation |
| **IRT core** (`lib/irt/`) | 3PL probability and information, EAP estimation and IQ conversion |
| **Item generators** (`lib/items/`) | Series, 3D rotation and verbal items, plus practice items |
| **MaRs-IB bank** (`lib/server/mars.ts`) | Server-only bank of 384 items from 64 templates with adaptive top-5 randomesque selection |
| **Seal** (`lib/server/seal.ts`) | AES-256-GCM sealing of session and result tokens |
| **Step ledger** (`lib/server/step-ledger.ts`) | One-time claims on Upstash Redis, with an in-memory fallback |
| **Attestation** (`lib/attestation/`) | Result commitment and the `Attestor` port for on-chain certification |
| **UI** (`components/`) | Test runner, item card, figure renderer, result view, header, footer and theme toggle |

## Technology Stack

- **Frontend**: Next.js 16.5 (App Router, Cache Components), React 19.3, TypeScript 5 (strict), one global stylesheet with CSS variables
- **Backend/API**: Next.js route handlers, Node `crypto` for AES-256-GCM and SHA-256
- **Storage**: Upstash Redis REST for the anti-replay ledger, no database
- **Animation**: Motion 12 with `reducedMotion="user"`
- **Testing**: Jest 30 with ts-jest, Playwright for end-to-end runs
- **Deployment**: Vercel, GitHub Actions on Node 22

## Key Features

1. **Adaptive matrices on a calibrated bank** — MaRs-IB items are picked by maximum information at the current θ, with no template repeated in a session.
2. **Score with its uncertainty** — every result shows the 90 % interval and percentile, not just a point IQ.
3. **Answer keys never reach the browser** — items are served without keys or parameters, and image names reveal nothing.
4. **Replay-proof sessions without a database** — sealed tokens plus a one-time step ledger stop token reuse and result probing.
5. **Effort checks** — server-side timing, rapid-guess detection and a certifiability flag on every result.
6. **Reproducible generated items** — any series or rotation item can be rebuilt from its seed and step for review.
7. **Ready for on-chain certification** — a salted hash commitment and an `Attestor` port, with no personal data on-chain.

## Testing Strategy

Unit tests in `lib/__tests__/` run with **Jest** and cover the IRT math (including θ recovery in simulation), the engine, and every item generator. A separate **adversarial suite** tries to cheat or break the test the way a hostile user would: tampered and reused tokens, out-of-range choices, inflated response times, ambiguous series and hidden cubes; when one fails, the code is fixed, never the test. Rotation items are verified by an independent geometric check, and the full 48-step flow has been run end to end in Chrome with Playwright (not yet a committed suite in `tests/`). CI runs `npm test` and `npm run build` on every pull request.

## Project Setup

```bash
npm install
```

```env
# Session sealing (server only, required in production)
SESSION_SECRET=base64-32-byte-key

# Anti-replay step ledger (server only, optional)
KV_REST_API_URL=https://your-db.upstash.io
KV_REST_API_TOKEN=your-upstash-token

# Site (public)
NEXT_PUBLIC_SITE_URL=https://testintelig.vercel.app
```

```bash
npm run dev      # development server on http://localhost:3000
npm test         # unit and adversarial tests
npm run build    # production build, also type-checks
```

MaRs-IB images and the server bank are generated by `tools/scripts/prepare-mars.mjs`; do not edit `public/m/` or `lib/server/data/mars-bank.json` by hand.

MaRs-IB (Chierchia et al., 2019) is licensed CC BY-NC 4.0, with IRT parameters from Zorowitz, Chierchia, Blakemore and Daw (2023) and the `ndawlab/mars-irt` data (MIT). This project is non-commercial for as long as it uses them.

---

Built for Spanish-speaking adults who want a free, honest estimate of their reasoning ability.
