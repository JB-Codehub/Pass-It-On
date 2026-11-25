# Pass It On — System architecture

**Version:** 1.0 | **Date:** 25 November 2026 | **Status:** Working baseline — owner review required

## Architecture direction
Use Next.js PWA and NestJS in a pnpm workspace. Proposed deployment topology is a modular monolith API with a separate worker process when needed; avoid microservices until a measurable reason exists.

```mermaid
flowchart TD
 W[Next.js PWA] --> A[NestJS API]
 A --> U[Application use cases]
 U --> D[Domain rules and policies]
 U --> P[Ports / contracts]
 I[Infrastructure adapters] -. implements .-> P
 I --> N[Neon PostgreSQL]
 I --> S[Supabase Auth]
 I --> R[Cloudflare R2]
 J[Worker] --> N
 A --> JQ[Transactional outbox in PostgreSQL]
 JQ --> J
```
Runtime calls reach adapters via injected contracts; compile-time dependencies point inward. Domain does not import provider SDKs. Composition root binds implementations. Diagram is a proposed clarification of the source architecture.

## Technology stack baseline
| Area | Technology |
|---|---|
| Frontend | Next.js App Router |
| Backend | NestJS |
| Language | TypeScript |
| Styling | Tailwind CSS |
| Client state | Redux Toolkit |
| Server state | TanStack Query |
| Forms | React Hook Form + Zod |
| Database | Neon PostgreSQL |
| Database driver | node-postgres |
| Authentication | Supabase Auth |
| Authorization | Custom RBAC + ABAC |
| Secrets | Infisical |
| Object storage | Cloudflare R2 |
| Real-time | Socket.IO |
| Background jobs | PostgreSQL |
| Logging | Pino |
| Monitoring | Sentry |
| API documentation | Swagger |
| Frontend testing | Vitest |
| Backend testing | Jest + Supertest |
| E2E testing | Playwright |
| Version control | GitHub |
| CI/CD | GitHub Actions |
| Package manager | pnpm |
| Application type | PWA |

## Data and integration ownership (proposed)
Neon stores application domain data; Supabase Auth owns authentication identity and token issuance; R2 stores media bytes; PostgreSQL holds metadata, jobs and outbox; Infisical supplies secrets; Socket.IO transports notifications/messages but is not durable storage. Keep development and production isolated.

## Deployment constraints
Free/sandbox services are a development preference, not a guaranteed production cost or capacity. Validate SMS charges, quotas, storage costs, hosting, backups, region and uptime before launch. Hosting provider and scale targets remain undecided.
