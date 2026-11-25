# Pass It On — Decision register

**Version:** 1.0 | **Date:** 25 November 2026 | **Status:** Working baseline — owner review required

## Recorded direction from the source and project discussion
| ID | Direction | Status |
|---|---|---|
| ADR-01 | Owner writes code manually; AI mentor/reviewer | User requested |
| ADR-02 | Next.js + NestJS + TypeScript + pnpm PWA | Source baseline |
| ADR-03 | Neon PostgreSQL + node-postgres | Source baseline |
| ADR-04 | Supabase Auth, custom RBAC/ABAC | Source baseline |
| ADR-05 | Infisical secrets for dev/prod | Source baseline |
| ADR-06 | Cloudflare R2 object storage | Source baseline |
| ADR-07 | Adapter/port boundaries and incremental dependency adoption | Source baseline |
| ADR-08 | PostgreSQL jobs, Socket.IO, Pino, Sentry, GitHub Actions | Source baseline |
| ADR-09 | Modular monolith with separate worker when needed | Proposed |
| ADR-10 | UUID keys, tenant-aware constraints, versioned REST and outbox | Proposed details |

## Outstanding approvals
| ID | Decision needed | Impact |
|---|---|---|
| O-01 | Exact MVP scope and commercial release boundary | Roadmap and budget |
| O-02 | Resident eligibility, invitation/approval rules | Identity and membership |
| O-03 | Listing types, moderation, revisions and prohibited items | Marketplace |
| O-04 | Offer/reservation/appointment/confirmation state transitions | Transaction correctness |
| O-05 | Cash handling, cancellation, expiry and dispute policies | Trust and support |
| O-06 | Permissions matrix and admin provisioning | Security |
| O-07 | Provider/broker verification and reuse policy | Commercial |
| O-08 | Full data dictionary, migration DDL, API contract and screens | Implementation |
| O-09 | Hosting, regions, provider quotas, SMS costs and budget | Operations |
| O-10 | Privacy, legal terms, retention, RPO/RTO, service targets | Production readiness |

## Document control
Source: Flow changes review.txt, sections 1–16 (project development roadmap and technical stack); project discussion on Neon, Supabase Auth, Infisical and hands-on development. The available material does not include the original detailed business flow, 67-table schema, screen designs or signed-off policies. This pack consolidates the baseline and clearly proposes additional design details; it is not a claim of final stakeholder approval or production readiness. Update decisions via Git pull requests; record rationale, date, consequences and superseded decisions.
