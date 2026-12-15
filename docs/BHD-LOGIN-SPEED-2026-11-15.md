# Login speed — 2026-11-15

## Symptoms
- `id.bhd-om.com/login` felt slow (seconds) instead of sub-second.
- On failed OAuth continue (e.g. to `r.bhd-om.com`), the button stayed on «جاري المعالجة…» even after the red credentials error.

## Causes
1. **UI:** `LoginForm` skipped `setLoading(false)` whenever `next` was an OAuth authorize URL, including failed attempts.
2. **API critical path:** `recordLoginEvent` was awaited before returning success/failure.
3. **Cold schema:** every new serverless instance ran ~25 `ALTER`/`CREATE` statements via `ensureIdentitySchema` before the first login query.
4. **Neon idle:** short `idle_timeout` dropped the pool; warm cron did not ping the identity DB.

## Fixes (portal v1.1.0+)
- Clear loading on error; keep spinner only for successful OAuth redirect.
- Fire-and-forget login event writes.
- Parallel `request.json()` + `assertIpAllowed`.
- Schema fast-path: one catalog check, skip DDL when markers exist.
- `idle_timeout` 60s; `/api/cron/warm` also runs `ensureIdentitySchema` + `select 1` and warms self origin.
- Login page mounts a background warm fetch.
