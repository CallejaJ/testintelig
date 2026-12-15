# lib Module

- Framework-free logic: nothing here imports React.
- `lib/server/` is server-only (`import "server-only"`): it holds the MaRs-IB answer manifest, token sealing and the step ledger. Components must never import it, not even types that pull values.
- `lib/assessment/engine.ts` is a pure state machine; time is passed in as `now`, never read inside.
- Every item is reproducible from (session seed, step). Do not use `Math.random` in generators; use `lib/rng.ts`.
- `strings.ts` holds every UI string; `site.ts` is the only place for URL, brand, version and author.
- Tests live in `__tests__/`; `adversarial.test.ts` tries to cheat or break the test. If it fails, fix the code.
