# Distributed Admin Login Rate Limit

## Provider and cost

The admin login endpoint uses Upstash Redis through the official `@upstash/ratelimit` and `@upstash/redis` SDKs. The HTTP-based client is compatible with Vercel Functions.

The implementation is designed for the Upstash Redis Free tier. Current published free-tier limits are 250 MB database storage, 500,000 commands per month, and 10 GB monthly bandwidth. These are provider limits, not an availability guarantee. Recheck the provider's pricing page before production use:

- https://upstash.com/pricing/redis
- https://upstash.com/docs/redis/sdks/ratelimit-ts/gettingstarted

No credit card is required for the published Free tier. Do not add a paid plan or payment method for this implementation.

## Policy

- Shared sliding-window limit: 5 login requests per IP per 15 minutes.
- Every login request consumes a slot, including successful and malformed-password attempts. This is intentionally stricter than counting only failed passwords.
- The IP address comes only from Vercel's `x-real-ip` edge header; client-supplied forwarded-for chains are not trusted.
- The IP is SHA-256 hashed before it becomes a Redis identifier.
- The Redis key prefix is versioned: `pluribus-journal:admin-login:v1`.
- SDK analytics and telemetry are disabled; the SDK's local blocked-request cache is disabled so Redis remains authoritative across instances.
- Redis errors, missing credentials, and missing trusted IP fail closed with HTTP 503. The endpoint never silently falls back to process-local memory or bypasses the limiter.
- Blocked requests return HTTP 429 and a `Retry-After` header.

## Required environment variables

Set these on the Vercel project for the intended environment:

- `UPSTASH_REDIS_REST_URL`
- `UPSTASH_REDIS_REST_TOKEN`

Keep both values server-side. Never prefix them with `NEXT_PUBLIC_`, commit them to Git, paste them into issues, or expose them in logs. Use a dedicated Upstash database/token for this project and rotate the token if it is exposed.

## Operational behavior

If Upstash is unavailable or the Free tier quota is exhausted, admin login is unavailable until the dependency recovers or its quota resets. This is an intentional fail-closed security trade-off. Existing authenticated sessions and other admin routes are not automatically revoked by a rate-limit outage.

The current policy is IP-based. It does not independently prevent distributed password spraying from many IP addresses. A future layer may add account-wide/global throttles and edge-level bot protection, with care to avoid locking out legitimate editors.

## Verification required before activation

1. Configure the two secrets in a non-production Vercel Preview environment.
2. Verify valid same-origin login succeeds.
3. Verify the sixth request from the same IP within the rolling 15-minute window returns 429 with Retry-After.
4. Verify another Vercel function instance sees the same limit.
5. Verify missing credentials, Redis errors, and missing trusted IP return 503 (fail closed).
6. Verify cross-origin login still returns 403.
7. Verify no Redis credentials or raw IP values appear in logs.
8. Confirm Free-tier usage stays within quota.

This change must not be merged into `main` or promoted to Production until the Preview checks above are completed and reviewed.
