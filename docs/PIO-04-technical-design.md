# Pass It On — Technical design

**Version:** 1.0 | **Date:** 25 November 2026 | **Status:** Working baseline — owner review required

## Proposed module boundaries
Identity, Access, Communities, Memberships, Listings, Media, Moderation, Favorites, Conversations, Offers, Deals, Appointments, Disputes, Notifications, Support, Reporting, Commercial, Audit, Jobs. These are candidate boundaries, not a fixed module count.

## Proposed directory convention
```text
apps/api/src/modules/<feature>/
  domain/           # entities, policies, state transitions
  application/      # use cases, ports
  infrastructure/   # SQL repositories, external adapters
  presentation/     # controllers, DTOs
  <feature>.module.ts
apps/api/src/infrastructure/  # cross-cutting platform services
apps/web/src/app/             # routes and layouts
apps/web/src/features/        # feature UI, query hooks, forms
packages/                    # shared code when justified
 database/                    # migrations and seeds
```
Create folders only as their responsibilities become necessary. Avoid generic abstractions before concrete use cases.

## Design patterns
| Pattern | When you will learn and implement it |
|---|---|
| Dependency Injection | NestJS foundation |
| Singleton lifecycle | Database pool and SDK clients |
| Factory | Infrastructure provider configuration |
| Adapter | Supabase and object storage |
| Repository | Database access |
| Unit of Work | Database transactions |
| Strategy | Moderation rules |
| Facade | Communication between business modules |
| State Machine | Listing and deal lifecycle |
| Observer | Business events |
| Transactional Outbox | Background processing |
| Decorator | Logging and instrumentation |
| Specification | Business eligibility rules |
| Idempotency | Safe repeated requests |

## Provider abstraction (proposed contracts)
- IdentityProvider: verifyAccessToken(token) returns normalized external identity; provider-specific errors translated at boundary.
- ObjectStorage: createUploadUrl(key, metadata), createReadUrl(key), delete(key). SDK remains in adapter.
- Repositories: domain-specific reads/writes accepting transaction context when needed. No raw SQL in controllers.
- UnitOfWork: execute callback using one checked-out PostgreSQL connection; commit on success, rollback on exception, release finally.
- NotificationSender: deliver normalized message; retry policy owned by worker, not business rules.

## Request and transaction lifecycle
HTTP request → correlation context → authentication/authorization → DTO validation → use case → policy checks → repository/transaction → response/error mapping. Exact NestJS interceptor/guard/pipe ordering follows framework lifecycle; do not assume this conceptual sketch is middleware order.

For a deal acceptance, authorize participant, lock relevant rows, validate state, update reservation/deal and insert outbox event in one transaction. Commit before external effects. Use idempotency keys scoped to caller/operation; compare request fingerprint before returning stored response.

## Code review standard
Strict TypeScript; explicit input validation; parameterized SQL; no SDK calls from domain; tests for failure and edge cases; migrations reviewed; no secrets in source; clear commit scope.
