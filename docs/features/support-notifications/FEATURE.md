# Support Notifications

## Workflow and business logic
Scoped support, abuse reports, safe notifications, outbox dedup and audit.

## Dependencies and contracts
Read [scope](../../00-project/PRODUCT_SCOPE.md), [rules](../../00-project/BUSINESS_RULES.md), [permissions](../../00-project/ROLES_AND_PERMISSIONS.md), [page registry](../../PAGE_REGISTRY.md), [form registry](../../FORM_REGISTRY.md), [database](../../01-architecture/DATABASE_SCHEMA.md), [API](../../01-architecture/API_DESIGN.md), and [state](../../01-architecture/STATE_MANAGEMENT.md).

## Implementation gates
Define actor, resource scope, valid prior and target states, required fields, transaction lock, expected version, idempotency, audit and events before coding. Use current revised requirements, not old archive assumptions. Use real server response and render all loading/failure states. No hidden client-only authorization.

## Tests and completion
Positive lifecycle, negative validation, unauthorized/cross-scope, duplicate/stale request and rollback/concurrency where relevant. Map acceptance IDs to unit, integration and Cucumber+Playwright tests; run reports; review UI and code manually. See [traceability](../../09-testing/TRACEABILITY.md). Do not mark unimplemented features complete.

## Web Push and notification center
See the [notification tests and deployment notes](../../09-testing/PUSH_NOTIFICATION_TEST_REPORT.md).
