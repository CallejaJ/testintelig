# Architecture

## Overview

The UI is a Next.js App Router app; the test runs in the browser while every scoring decision happens in Vercel functions under `app/api/test/`. Session state travels as an encrypted token, so there is no database yet; a one-time step ledger (Upstash Redis in production) blocks token replay. Item generation and IRT scoring are framework-free TypeScript in `lib/`.

## Components

| Component | Location | Role |
|---|---|---|
| **App shell** | `app/layout.tsx` | Metadata, theme script, JSON-LD, header and footer |
| **Pages** | `app/page.tsx`, `app/test/page.tsx`, `app/metodo/page.tsx` | Landing, test runner and method and licences page |
| **Test runner** | `components/TestRunner.tsx` | Consent, block intros, timer, practice feedback and result screen |
| **Item views** | `components/ItemCard.tsx`, `components/Figure.tsx` | Render matrices, series, 3D figures and verbal items |
| **IRT engine** | `lib/irt/` | 3PL probability and information, EAP estimate, IQ conversion |
| **Item generators** | `lib/items/` | Deterministic series and 3D rotation generators, Spanish verbal bank |
| **Assessment engine** | `lib/assessment/` | Test plan, pure state machine (`serve`, `answer`) and result |
| **Attestation port** | `lib/attestation/` | Result commitment and the `Attestor` interface for on-chain certification |
| **Server services** | `lib/server/` | MaRs-IB bank, token sealing, step ledger, response sink, use cases |
| **API** | `app/api/test/{start,next,answer}` | Start a session, serve the next item, record an answer |

## Data Flow

| Step | From | To | Data |
|---|---|---|---|
| 1 | Browser | `POST /api/test/start` | Consent; returns a sealed session token |
| 2 | Browser | `POST /api/test/next` | Token; server picks or generates the item, claims the step and returns the view without the key |
| 3 | Browser | `POST /api/test/answer` | Token, step, choice, client time; server checks the time limit, claims the step and returns a new token |
| 4 | Server | Browser | After the last item: result, commitment, salt and a sealed result token |

## External Services

| Service | Used for | Key | Where it is restricted |
|---|---|---|---|
| **Vercel** | Hosting and functions | none | n/a |
| **Upstash Redis** | One-time step ledger | `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Server only |

## Constraints

- MaRs-IB images and parameters are CC BY-NC and MIT respectively; the app must stay non-commercial while it uses them.
- `SESSION_SECRET` is mandatory in production; without it the API fails closed.
- Without Redis the step ledger is per instance, so replay protection is partial on serverless.
- Item parameters for in-house items are provisional priors until the calibration phase.
