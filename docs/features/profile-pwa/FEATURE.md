# Profile Pwa

## Workflow and business logic
Privacy preferences, availability, membership exit, secure shell-only cache, accessible navigation.

### Install the web app

The root layout publishes the Pass It On manifest on every route. Its app ID, scope and launch route are `/`, and the browser opens the installed app in a standalone window. Use the browser's install command on HTTPS or localhost. The installation fix uses browser metadata and leaves offline support as a separate milestone.

AC-PWA-001 requires the welcome and sign-in pages to advertise the same manifest without Chromium installability errors. The browser check also decodes the required 192 px and 512 px icons and checks the root launch route.

## Dependencies and contracts
Read [scope](../../00-project/PRODUCT_SCOPE.md), [rules](../../00-project/BUSINESS_RULES.md), [permissions](../../00-project/ROLES_AND_PERMISSIONS.md), [page registry](../../PAGE_REGISTRY.md), [form registry](../../FORM_REGISTRY.md), [database](../../01-architecture/DATABASE_SCHEMA.md), [API](../../01-architecture/API_DESIGN.md), and [state](../../01-architecture/STATE_MANAGEMENT.md).

## Implementation gates
Define actor, resource scope, valid prior and target states, required fields, transaction lock, expected version, idempotency, audit and events before coding. Use current revised requirements, not old archive assumptions. Use real server response and render all loading/failure states. No hidden client-only authorization.

## Tests and completion
Positive lifecycle, negative validation, unauthorized/cross-scope, duplicate/stale request and rollback/concurrency where relevant. Map acceptance IDs to unit, integration and Cucumber+Playwright tests; run reports; review UI and code manually. See [traceability](../../09-testing/TRACEABILITY.md). Do not mark unimplemented features complete.
