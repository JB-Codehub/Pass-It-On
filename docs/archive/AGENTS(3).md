# Codex instructions — Pass It On

Read README.md and docs/ARCHITECTURE.md before changing code. The repository is a hybrid modular monolith with Next.js PWA and hosted PostgreSQL. Do not implement all planned modules in one pass.

For each task:
1. Read current contracts, schema, existing module and acceptance criteria.
2. Create `feature/<scope>` from main; do not merge or deploy without approval.
3. Define permissions, feature key, allowed state transitions, edge cases and tenant boundaries. New keys must be registered in code and through an additive migration or controlled seed.
4. Implement one vertical slice: migration, repository/service/controller, validated DTOs, React UI, TanStack hooks, tests and docs. Redux is UI state only; TanStack handles server state. Auth secrets stay in memory/HttpOnly cookies.
5. Reuse shared UI, config, guards and API layer. Server independently verifies identity, membership, permissions, record ownership, workflow state and feature availability. Parameterize SQL. Use DB transaction and optimistic version for critical transitions. No arbitrary executable config.
6. Test valid and denied requests, cross-community access, duplicate/concurrent operations, error/loading/empty states and mobile UI. Do not mark a feature complete without actual evidence; note skipped tests.
7. Run typecheck, build and tests. Update docs/FEATURE_TRACKER.md with changed files, test evidence, limitations and migration command. Provide manual test steps and stop for review.

Use Tailwind and the supplied Pass It On palette. Keep animations accessible; stop camera when leaving screens. Use HTTPS for deployed camera/PWA, and never cache private API responses in service worker. Do not create secrets or credentials in Git. No Docker requirement. Do not silently modify production databases. Use hosted dev database and isolated test database.

## Feature-first acceptance contract (v0.2)
- Read `docs/FEATURE_ORIENTED.md`, `docs/USE_CASES.md` and `docs/E2E_TESTING.md` before implementing a new feature.
- Maintain stable IDs in `features/catalog.json`, feature README and `.feature` Gherkin. Planned cases must stay `@planned` until code and real assertions exist.
- Put page implementation inside the owning frontend feature module; keep framework route wrappers thin. Use feature-owned Nest modules; keep JWT, DB, and authorization shared.
- Use real browser/API tests through shared three-phase scenario implementation. Do not duplicate Playwright and Cucumber assertion logic. Include happy path, validation, RBAC, tenant isolation, race/idempotency if relevant, and lifecycle failures.
- Only run reset/seed on a dedicated disposable `_e2e` database. Never use production credentials or store real user data in test reports.
- Update `docs/FEATURE_TRACKER.md` with actual test results and scenario IDs. Run build/typecheck/unit/catalogue tests and acceptance tests before asking for merge approval. Do not mark NOT RUN as PASSED.
