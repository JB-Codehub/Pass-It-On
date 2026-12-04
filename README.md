# Pass It On — MVP v2 specification pack

Authoritative draft, 2026-12-03. Start with [AGENTS.md](AGENTS.md), [docs/00-project/DECISIONS.md](docs/00-project/DECISIONS.md), and [docs/PAGE_REGISTRY.md](docs/PAGE_REGISTRY.md). All new documents are proposed implementation contracts, not proof of a working deployment. The archive contains 15 original source documents, retained unchanged for historical traceability; never use old OTP-only, predefined category, detailed attribute, provider or schema assumptions in preference to the revised requirements. Unchanged legacy workflows remain requirements only where consistent with current decisions. Original visual references and linked diagrams were not available in this pack.

This checkout includes the runnable reference foundation described below. The original execution report describes a different starter snapshot. Full resident and staff workflows remain planned.

## Reading order
1. AGENTS.md → product scope and decisions → roles and permissions.
2. Architecture, database, API, state management and design system.
3. [PAGE_REGISTRY.md](docs/PAGE_REGISTRY.md) and [FORM_REGISTRY.md](docs/FORM_REGISTRY.md) → target page/form → feature workflow.
4. Testing strategy, Gherkin scenarios, traceability and release gates.
5. Archive only for compatible detail; escalate unresolved contradictions.


## Run the local reference foundation

Use Node 22.13+ and npm. Install the locked dependencies with `npm ci`. From the repository root, run the following in order. Keep the database and the two application processes running in separate terminals.

1. `npm run db:local` starts a workspace-specific PostgreSQL cluster on loopback port 55432. Local credentials and data are stored under the ignored `.local/` directory. Alternatively, configure a dedicated development PostgreSQL URL in `.env`, with `PIO_DB_ENV=development`.
2. `npm run db:migrate` applies ordered SQL files transactionally and records their checksums. `npm run db:seed` inserts the three supplied synthetic communities. Roles come from the migration. Categories require a resident suggestion and staff approval.
3. `npm run dev:api` serves the health endpoint at http://127.0.0.1:3002/api/v1/health.
4. `npm run dev:web` serves the five fixture-based compositions at http://127.0.0.1:3000/reference/home. The web preflight copies the supplied public assets into the Next app.

| Location | Purpose |
|---|---|
| src/apps/web/src/app/reference | Resident home, marketplace, listing details, listing form and admin review queue |
| src/apps and src/packages | Application workspaces and shared package boundaries |
| src/database/migrations and src/database/run.mjs | PostgreSQL schema, migration ledger and development seed runner |
| src/seed and public | Supplied synthetic content and brand assets |
| artifacts | Source visual references and brand token exports |
| reports | Generated screenshots and visual review outputs |
| src/tests/unit, src/tests/integration, src/tests/features and src/tests/steps | Validation, isolated database and browser checks |

Run `npm run lint`, `npm run typecheck`, `npm run build`, `npm run test:unit`, and `npm run test:integration`. The integration suite uses the workspace-local PostgreSQL instance and creates a unique disposable database. For browser checks, start the web app, install Chromium with `npx playwright install chromium` or set `PIO_BROWSER` to a compatible executable, then run `npm run test:bdd`.

## Try invited resident registration

With the local database, API and web server running, apply migrations and run `npm run db:invite`. Open `.local/resident-invitation.html` in a browser and follow the link. Each local invitation has one use and expires after one day. The registration session uses an HTTP-only cookie. Refresh `/pending` to see the current membership status. The private `/marketplace` checks live membership permission. Design fixtures remain under `/reference`.

The API development command reads the root `.env`. Its trusted `APP_ORIGIN` defaults to `http://127.0.0.1:3000`. Use that origin when testing locally. Keep the invitation file and `.local` credentials private.
