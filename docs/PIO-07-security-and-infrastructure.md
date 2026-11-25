# Pass It On — Security and infrastructure

**Version:** 1.0 | **Date:** 25 November 2026 | **Status:** Working baseline — owner review required

## Provider baseline
| Service | Responsibility | Boundary |
|---|---|---|
| Neon PostgreSQL | Domain data, transactions, jobs | pg pool and repository adapter |
| Supabase Auth | OTP identity and access tokens | Identity provider adapter |
| Infisical | Development/production secrets | Runtime configuration injection |
| Cloudflare R2 | Object storage | Storage adapter |
| Sentry | Monitoring | Instrumentation adapter |
| Pino | Structured logs | Logger abstraction where useful |

## Proposed security controls
Separate development/staging/production accounts or projects and credentials. Keep repository private; commit only .env.example placeholders; never log secrets or OTPs. Validate configuration at startup. Use least-privilege database accounts and scoped storage credentials. Rotate keys and revoke compromised credentials. Use server-only service credentials; expose only explicitly public frontend settings.

Verify Supabase token signature, issuer, audience and expiry against configured identity provider. Map stable external subject to internal user. Enforce RBAC plus ABAC (community membership, ownership, state); do not trust client-supplied role or community. Require admin MFA as planned. Rate-limit OTP, login, messaging and uploads; restrict upload size/type and verify content. Use TLS, restricted CORS, and secure session handling. Keep audit events for privileged changes and redact PII in logs.

## Configuration inventory (proposed names)
```dotenv
NODE_ENV=development
PORT=3001
CORS_ORIGINS=http://localhost:3000
DATABASE_URL=
SUPABASE_URL=
SUPABASE_PUBLISHABLE_KEY=
OTP_PROVIDER=supabase
STORAGE_DRIVER=r2
S3_ENDPOINT=
AWS_REGION=auto
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_S3_BUCKET=
WORKER_POLL_INTERVAL_MS=5000
WORKER_MAX_RETRIES=5
VAPID_PUBLIC_KEY=
VAPID_PRIVATE_KEY=
SENTRY_DSN=
```
Names are illustrative, not a verified SDK configuration. OTP_API_KEY from earlier notes is provider-specific and should only be added if needed. Store secret values in Infisical, inject at runtime; CI and production use scoped machine identity. R2 S3-compatible settings require provider endpoint. Never reuse production SMS or database secrets in dev.

## Cost and compliance gates
Free plans and SMS costs have not been verified. Check limits, billing alerts, region/data residency, recovery, OTP delivery and provider contracts before production. A target below 1,000 users does not guarantee zero cost. Retention, privacy notices and legal requirements need explicit owner review.
