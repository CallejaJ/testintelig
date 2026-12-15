# API Module

- `test/start`, `test/next` and `test/answer` are the only routes; all are `POST` and return `Cache-Control: no-store`.
- Validate every body and answer `400` on bad input and `409` on a `SessionError` (expired, replayed or invalid session).
- Never return `key`, item parameters, template ids or the session seed to the client.
- `SESSION_SECRET` is required in production; `KV_REST_API_URL` and `KV_REST_API_TOKEN` enable the Redis step ledger.
- Logic lives in `lib/server/test-service.ts`; keep route files thin.
