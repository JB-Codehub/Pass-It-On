# Admin access and Global marketplace

This audit batch covers the administrator scope and listing visibility requested with the engineering brief. The [page registry](../PAGE_REGISTRY.md), [form registry](../FORM_REGISTRY.md), [module map](../00-project/MODULE_MAP.md), and [test traceability](../09-testing/TRACEABILITY.md) are the existing inventories for the wider application.

| Finding | Expected behavior | Baseline gap | Change |
|---|---|---|---|
| AC-ADM-SCOPE-01 | A Super Admin can administer every community. A Community Admin can manage users and retain existing operations in assigned communities. | The platform role could list other communities but commonly needed a community grant to open or manage them. Staff invitations and activation were platform-only. | Apply platform or scoped authority in the admin workspace, commands and invitation eligibility. The invitation grants only the Community Admin role in its source community. |
| AC-GLOBAL-01 | A seller can include a published listing in Global marketplace. Approved residents can discover it across communities. | Listings, search and media were all strictly local. | Add a community-only default, seller opt-in, separate marketplace audience control, and matching catalog and media checks. |

## Field and access mapping

| UI | API | Storage and rules |
|---|---|---|
| Show in Global marketplace | `save-compose-draft.fields.globalMarketplace`, `submit.globalMarketplace`, `edit-listing.globalMarketplace` | Working draft JSON and `listings.global_marketplace` in migration 015. Edits retain the existing moderation workflow. |
| Global marketplace | `GET /api/v1/catalog?audience=global` and scoped listing media reads | Approved viewer membership and eligible published listing. Require an active origin community, category, seller and seller membership. |
| Add a community administrator | `invite-admin` with scope, identity, and activation token digest | A current platform or same-community staff grant authorizes the action. Role and scope are assigned server-side. |

Skills used include `pio-architecture`, `pio-marketplace`, `pio-ui`, `pio-quality` and `supabase-postgres-best-practices`. Follow-up audit scope includes the wider page inventory, reusable form primitives, upload presentations and remaining journey coverage.

## Verification

Lint, TypeScript checks and the production build passed locally. The isolated PostgreSQL and unit run passed 21 tests. Cucumber through Playwright passed 18 scenarios and 80 steps, including discovery by a resident of a second community. The visibility control was visually checked at 390 and 1440 pixels. See the executable [integration tests](../../src/tests/integration/portal.test.mjs) and [browser scenarios](../../src/tests/features/portal.feature).

The change is ready for owner review. Hosted rollout requires migration `015_global_marketplace.sql` and release approval.
