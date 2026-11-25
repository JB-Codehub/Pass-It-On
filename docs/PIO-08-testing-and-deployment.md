# Pass It On — Testing and deployment

**Version:** 1.0 | **Date:** 25 November 2026 | **Status:** Working baseline — owner review required

## Test strategy
| Level | Tools | Coverage |
|---|---|---|
| Unit | Jest / Vitest | Domain policies, state transitions, validation, UI behavior |
| Integration | Jest, PostgreSQL test database | SQL constraints, migrations, transactions, concurrency |
| API | Supertest | HTTP contracts, auth, role and tenant checks, error mapping |
| E2E | Playwright | Community creation, resident onboarding, listing, messaging, deal |
| Operational | Health probes, logs, Sentry | Readiness, job failure, recovery, alerts |

## Proposed critical cases
- Cross-community ID access and unauthorized admin actions denied.
- OTP expiry and invalid tokens handled; suspended members denied according to approved policy.
- Unapproved listings not published; upload ownership enforced.
- Concurrent offers cannot reserve the same single item twice (if policy approved).
- Duplicate requests/messages and worker retries do not duplicate effects.
- Failed transaction rolls back data and outbox together; job retry and dead-letter behavior observable.
- Restore from backup tested before production; logs contain no tokens or secrets.

## CI/CD proposal
Pull request: install locked dependencies, lint, typecheck, unit tests, integration tests, build; run E2E against isolated environment. Merge after review. Staging: run compatible migrations with scoped credentials, deploy, smoke test. Production: approval, backup/recovery readiness, migration plan, deployment, health and smoke checks. Roll back application where compatible; database changes need explicit recovery strategy, not automatic destructive rollback.

## Release gate
Documented requirements accepted; tests pass; tenant isolation reviewed; no critical unresolved security findings; secrets isolated; monitoring and backups configured; release notes and recovery runbook ready. No evidence of completed implementation or deployment is available.
