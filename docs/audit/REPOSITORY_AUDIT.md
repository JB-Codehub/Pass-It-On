# Repository audit and remediation backlog

## Coverage and evidence

Baseline `bf93f4d`, with the tested changes in this workspace recorded separately. The inventory covers the web routes and feature directories, API controllers and workspace command dispatcher, and migrations 001–016. Findings marked **confirmed** have an identified implementation path or absence. **Suspected** items require a measurement or environment test. The inventory does not imply that every state of every route was exercised.

## Implementation and verification report

| Slice | Implementation and authorization | Verification | Status |
|---|---|---|---|
| AUD-02, AC-STAFF-SELL-01–04 | Migration 017 records staff provenance and allows a scoped staff-owned working draft without a membership row. The scoped service authorizes draft and sale operations in its transaction. Accepted staff submissions record approval with the listing revision. The shared dialog uses the existing composer. | Unit input checks, isolated PostgreSQL role and scope checks, draft and publication checks, buyer conversation, and mobile composer. Resident moderation and edit checks reran. | COMPLETE locally |
| AUD-04, AC-COM-EMPTY-01, AC-COM-FORM-01 and AC-COM-QR-01 | Neutral empty scope beside search. Duplicate slug returns a 409 and retains entered data. Reopening a live QR preserves its URL, revocation disables it, and the replacement has a distinct token. | Browser empty state, required fields, malformed slug, duplicate response, draft activation, QR reopen, revoke and reissue. PostgreSQL checks cover scoped sharing and invitation use. | COMPLETE locally |
| AUD-03, AC-PROFILE-01–04 | Private GET/POST profile API. Existing profile version gates writes. Session and CSRF checks scope the command to its owner. The password change stores only a salted hash and revokes other sessions in the same transaction. The header avatar links to the standalone form. | Unit validation, PostgreSQL invalid password/CSRF and stale version checks, old-password denial, sign-in with replacement, and desktop/mobile browser photo and confirmation flows. | COMPLETE locally |
| Existing admin onboarding, AC-ADM-SCOPE-01 and AC-FRM-008-01 | Community creation, Community Admin and Super Admin activation were rechecked through the existing UI and invitation API. | Browser creation and activation for both roles. The Community Admin chooser excludes Super Admin. | TESTED for these journeys |

Executed commands and results:

- `npm run lint`, `npm run typecheck`, `npm run build` passed.
- `node --test src/tests/unit/*.test.mjs src/tests/integration/*.test.mjs` passed 25 tests.
- `npm run test:bdd` passed 20 scenarios and 90 steps with the installed Chromium Headless Shell.
- `npm run db:migrate` applied 017 to the loopback development database. The database suites applied migrations independently in disposable databases.
- Screenshots reviewed for the staff post dialog at 390px and the profile form at 390px and 1440px. Browser assertions checked horizontal fit for the profile. The local API health and sign-in page returned HTTP 200.

The working tree contains the source and documentation changes. Live production recovery, production passkey verification, hosted upload limits and the remaining lifecycle backlog are outside the verified release. No hosted migrations or deployment were executed for this update.

| Workflow and entry points | Implementation path | Evidence scope |
|---|---|---|
| Landing and reference pages | `app/page.tsx` → `features/landing` and `features/welcome`. The five reference routes use `app/reference` and fixture catalogue data. | Public content and representative browser scenarios. Reference pages are design fixtures. |
| Sign-in, invite, pending, join and staff security | `features/identity` and resident routes → Next API proxy or server request → identity controllers and services → users, grants, invitations, redemptions, sessions, throttles and WebAuthn records. | Login, invitation and membership tests. Hosted recovery and staff passkey ceremony remain open. |
| Admin home, Community, QR, Administrators and Users | `admin-home.tsx` → community settings, invitations and directory → workspace read/command and share endpoints → communities, memberships, invitations, grants and audit. | Create/activate and invitations exercised. Full lifecycle and limits below. |
| Marketplace, Saved and Post & Sell | `browse`, `saved-items`, `post-list`, `composer`, `availability`, `working-draft`, `portal-media` and `gallery` → catalog, favorites, media, workspace → listings, revisions, compose drafts, categories, bookmarks and media. | Local, global, moderator and seller scenarios. Larger hosted payloads unverified. |
| Conversations, appointments, reservations, transactions and dispute desk | `inbox.tsx` and `admin/deals` → coordination and dispute services → threads, messages, appointment changes, reservations, confirmations, disputes and transactions. | Representative participant and dispute scenarios. History pagination and recovery below. |
| Providers, services, offers, announcements and alerts | `publishing.tsx` and `notification-center.tsx` → workspace and notification endpoints → providers, services, categories, announcements, preferences, events and reads. | Creation and visibility checks. Editing and delivery gaps below. |
| Profile and PWA | Header avatar → avatar command → users avatar/version. Layout and public manifest → installability. | Avatar update and PWA manifest/installability exercised at baseline. Dedicated profile and offline behavior reviewed separately. |
| Cross-cutting | App layouts, loading and error boundaries, Next API proxy, Nest application bootstrap, command schemas, migrations and tests. | Source inventory and data ownership review. Runtime performance and security certification require separate evidence. |

Paths in the backlog are relative to the repository root. Line references are baseline anchors and may move as the remediation changes are applied.

## Prioritized backlog

| ID / severity / evidence | Module, location and actual behavior | Expected behavior and implementation | Acceptance and required tests | Effort / dependencies |
|---|---|---|---|---|
| AUD-01 · P0 · Confirmed release gate | Identity recovery, `docs/00-project/DECISIONS.md:21` and `src/apps/api/src/modules/identity/registration.controller.ts:21`. Login and passkey endpoints exist. Account recovery is still a policy and implementation gap. | Approve recovery ownership and proof, implement a revocable one-time recovery ceremony and audit. | Expired, replayed, invalid and authorized recovery, then session and passkey revocation checks. Verify over HTTPS. | 3–5 days. Owner decision, secure delivery and production RP configuration. |
| AUD-02 · P1 · Confirmed baseline defect | Admin selling, `operations.service.ts:188,369` under `src/apps/api/src/modules/administration`. The composer depends on resident membership, and seller coordination also requires membership. | Allow verified staff to sell in authorized active communities with server-derived provenance and auditable automatic approval. Reuse the composer. | Staff drafts, publication, buyer contact and eligibility after revoke. Cross-scope denial, invalid media, resident moderation regression. | 2–3 days. Role grants, migration 017. |
| AUD-03 · P1 · Confirmed baseline defect | Profile, `src/apps/web/src/features/administration/shop-shell.tsx:142`. Header uploads avatars immediately. No page collects and saves name, photo deletion or password confirmation together. | Add a profile route, scoped mutation, current-password verification and protected session invalidation. Make the header photo a link. | Keyboard and mobile, mismatched or wrong password, invalid photo, stale or concurrent writes, logout of other sessions and persistence after reload. | 2–3 days. Identity hashing, session policy and image normalization. |
| AUD-04 · P2 · Confirmed baseline gap | Community, `shop-shell.tsx:113–128` and `community-invitations.tsx:58–109` under `src/apps/web/src/features/administration`. Empty scope displays a chooser with no choice. QR creation and sharing exist, but the end-to-end revoke/reissue sequence is missing. | Render an explicit empty scope and test creation validation, draft activation, reopen, revoke and replacement without removing history. | Empty database view, duplicate slug, invalid fields, same live link on reopen, old link rejected, replacement works. | 1 day. Isolated DB, QR fixtures. |
| AUD-05 · P1 · Confirmed | Community lifecycle, `src/apps/api/src/modules/administration/operations.schema.ts:105–115`. Draft and activate exist. No versioned lifecycle command handles suspend/reactivate/archive and related resources. | Add lifecycle transitions with dependent-state policy, history and confirmation. | Stale version, suspended visibility, pending invite invalidation, active-deal handling and reactivation. | 2–3 days. Dependent-deal and retention policy. |
| AUD-06 · P1 · Confirmed | Membership decisions, `operations.service.ts:640` and `admin-home.tsx:540` in their respective administration folders. Approve exists, but reject, suspend and reactivate workflow is absent. | Add scoped, reasoned decisions and status history with immediate access checks. | Scope and version denial, visibility after suspend, reactivation and pending rejection. | 2 days. Membership rules and notification copy. |
| AUD-07 · P1 · Confirmed | Staff lifecycle, `src/apps/web/src/features/administration/community-panel.tsx:103–139`. Scoped grants have controls. Platform grant lifecycle and controlled invitation recovery are unavailable. | Define platform-owner continuity and staff invitation revocation, then add supported actions and history. | Last-owner protection, cross-scope denial, replay, expired/revoked invitation and platform escalation. | 2–3 days. Recovery policy and owner safeguards. |
| AUD-08 · P1 · Confirmed | Product checks, `src/database/migrations/001_core.sql:21` and `src/apps/web/src/features/administration/admin-home.tsx:459`. Verification data exists. Review queue only exposes approve/reject rather than complete assignment, consent, inspection and badge workflow. | Add scoped verifier workflow and revision-bound badge, and align public claims with what ships. | Consent decline, unauthorized or own listing assignment, checklist failure, badge invalidation on revision. | 4–6 days. Inspection terms, notification and role policy. |
| AUD-09 · P1 · Confirmed | Service and provider operations, `src/apps/api/src/modules/administration/community-data.ts:109`. Commands cover creation and publication states. Service edit, provider clearance lifecycle, broker and enquiry workflows are incomplete. | Add versioned edits, clearance transitions and mediated enquiries in separate slices. | Expired or wrong-scope provider, stale edits, visibility changes and tracked enquiry. | 4–6 days. Provider policy and approved enquiry handling. |
| AUD-10 · P1 · Confirmed | Support, audit and analytics, `docs/PAGE_REGISTRY.md` and `operations.controller.ts:131`. No matching staff pages for several specified workflows. Audit is recorded without a scoped reader for staff. | Add scoped support case and audit views. Scope metrics to approved definitions. | Same and cross-scope audits, redaction, filters, pagination and real data in metrics. | 4–6 days. Retention, case policy and reporting contracts. |
| AUD-11 · P2 · Confirmed | Admin lists, `operations.service.ts:254,271` and `community-data.ts:83`. The server caps residents, listing review and invitations. Client search only searches rows already loaded. | Add scoped server-side search and cursor pagination, including visible empty states. | More than each limit, deterministic order, filters and no older inaccessible items. | 2–3 days. Query indexes and route contract. |
| AUD-12 · P2 · Confirmed bound, suspected scale impact | Directory, `src/apps/api/src/modules/administration/community-data.ts:15`. Base64 avatar bytes and last-session lookups are included in directory responses. | Measure on large community fixtures and move photos to bounded authorized media URLs if warranted. | Compare payload size and query plans at representative sizes. Verify photos remain private and revocation is effective. | 1–2 days. Baseline metrics and media architecture. |
| AUD-13 · P2 · Confirmed | Public claims and reference separation, `src/apps/web/src/features/landing/data.ts:264,306` and `features/listings/catalogue.ts:1`. Landing data includes example offers and unshipped inspection claims. Fixture routes render working examples. | Label or remove illustrative commercial data and align trust copy with active features. Isolate references where release scope requires it. | Public offers clearly identified, no implication of live stock or verified badge, reference fixtures absent from authenticated catalogue. | 0.5–1 day. Approved marketing copy. |
| AUD-14 · P2 · Suspected | Hosted uploads, `src/apps/web/src/features/listings/portal-media.tsx:14` and `src/apps/web/src/app/api/v1/[...path]/route.ts:44`. JSON base64 passes through a separate web route to the API. Full supported-size transfers have not been verified on the hosted environment. | Verify limits and error recovery. If blocked, adopt scoped staged uploads with size bounds and orphan cleanup. | Hosted largest supported multipart mix, interrupted upload, bad MIME, oversized and orphan handling. | 1 day to verify, 3–5 days to change storage. Hosted staging. |
| AUD-15 · P2 · Confirmed pending scope | Alerts and PWA, `src/apps/api/src/modules/administration/notifications.ts:10` and `docs/features/profile-pwa/FEATURE.md`. In-app alerts and installability exist. Push and private offline workflows are unfinished. | Finish only approved delivery and offline behavior with safe session isolation. | Unsubscribe, expired session, offline retry and no private cached data after logout. | 2–4 days. Delivery policy and cache threat model. |
| AUD-16 · P2 · Confirmed | Operational errors, `src/apps/web/src/app/admin/page.tsx:25` and `src/apps/web/src/features/administration/admin-home.tsx:98`. Scaffolded catch-all paths lose useful field error context, and admin data errors reach a generic framework boundary. | Preserve fields and show actionable failures for invalid, duplicate, forbidden, stale and network cases. | Inject API errors and offline conditions, verify keyboard recovery and no false success. | 1–2 days. Stable API error contract. |
| AUD-17 · P3 · Confirmed | Verification and documentation, `docs/09-testing/TRACEABILITY.md` and `docs/13-tracking/IMPLEMENTATION_STATUS.md`. Historical completion language and current workflow coverage differ. | Mark evidence per environment and scenario, and keep incomplete lifecycle tasks open. | Fresh commands and outcomes linked to acceptance IDs. No fixture or skipped behavior claimed as tested. | 0.5 day ongoing. Suite logs and release evidence. |

## Remediation order

Complete and verify the scoped admin seller, community QR edge coverage and profile slices. Resolve the production recovery decision and verify its security boundary. Then finish the administrator, community and resident lifecycle gaps, followed by moderation, verification, provider and support workflows. Validate suspected performance and hosting issues with measurements before assigning a fix.

## Source inventory

This index is a static inventory for follow-up review. The execution report records the routes and states actually exercised.

### Web routes and boundaries

- `src/apps/web/src/app/(resident)/error.tsx`
- `src/apps/web/src/app/(resident)/join/[token]/loading.tsx`
- `src/apps/web/src/app/(resident)/join/[token]/page.tsx`
- `src/apps/web/src/app/(resident)/layout.tsx`
- `src/apps/web/src/app/(resident)/login/page.tsx`
- `src/apps/web/src/app/(resident)/marketplace/[[...section]]/page.tsx`
- `src/apps/web/src/app/(resident)/pending/page.tsx`
- `src/apps/web/src/app/(resident)/profile/page.tsx`
- `src/apps/web/src/app/(resident)/register/loading.tsx`
- `src/apps/web/src/app/(resident)/register/page.tsx`
- `src/apps/web/src/app/(resident)/saved/page.tsx`
- `src/apps/web/src/app/(resident)/staff-security/page.tsx`
- `src/apps/web/src/app/admin/deals/page.tsx`
- `src/apps/web/src/app/admin/page.tsx`
- `src/apps/web/src/app/api/v1/[...path]/route.ts`
- `src/apps/web/src/app/forbidden.tsx`
- `src/apps/web/src/app/layout.tsx`
- `src/apps/web/src/app/page.tsx`
- `src/apps/web/src/app/reference/admin/page.tsx`
- `src/apps/web/src/app/reference/home/page.tsx`
- `src/apps/web/src/app/reference/layout.tsx`
- `src/apps/web/src/app/reference/listing/[id]/page.tsx`
- `src/apps/web/src/app/reference/marketplace/page.tsx`
- `src/apps/web/src/app/reference/sell/page.tsx`
- `src/apps/web/src/app/unauthorized.tsx`

### Web feature and component modules

- `src/apps/web/src/components/Cards.tsx`
- `src/apps/web/src/features/administration/admin-home.tsx`
- `src/apps/web/src/features/administration/community-invitations.tsx`
- `src/apps/web/src/features/administration/community-panel.tsx`
- `src/apps/web/src/features/administration/community-settings.tsx`
- `src/apps/web/src/features/administration/deal-review.tsx`
- `src/apps/web/src/features/administration/form-dialog.tsx`
- `src/apps/web/src/features/administration/notification-center.tsx`
- `src/apps/web/src/features/administration/profile-card.tsx`
- `src/apps/web/src/features/administration/publishing.tsx`
- `src/apps/web/src/features/administration/shop-home.tsx`
- `src/apps/web/src/features/administration/shop-shell.tsx`
- `src/apps/web/src/features/feedback/feedback.tsx`
- `src/apps/web/src/features/identity/invitation.tsx`
- `src/apps/web/src/features/identity/login-form.tsx`
- `src/apps/web/src/features/identity/password-field.tsx`
- `src/apps/web/src/features/identity/profile-form.tsx`
- `src/apps/web/src/features/identity/registration-form.tsx`
- `src/apps/web/src/features/identity/server.ts`
- `src/apps/web/src/features/landing/components/BrandStatement.tsx`
- `src/apps/web/src/features/landing/components/CinematicNav.tsx`
- `src/apps/web/src/features/landing/components/CommunityConnection.tsx`
- `src/apps/web/src/features/landing/components/FinalCtaFooter.tsx`
- `src/apps/web/src/features/landing/components/HeroSection.tsx`
- `src/apps/web/src/features/landing/components/InteractiveDemo.tsx`
- `src/apps/web/src/features/landing/components/LocalOffers.tsx`
- `src/apps/web/src/features/landing/components/LocalServices.tsx`
- `src/apps/web/src/features/landing/components/MarketplacePreview.tsx`
- `src/apps/web/src/features/landing/components/OnboardingSection.tsx`
- `src/apps/web/src/features/landing/components/SecondLifeJourney.tsx`
- `src/apps/web/src/features/landing/components/TrustSection.tsx`
- `src/apps/web/src/features/landing/data.ts`
- `src/apps/web/src/features/landing/motion.ts`
- `src/apps/web/src/features/landing/sections.ts`
- `src/apps/web/src/features/landing/session.tsx`
- `src/apps/web/src/features/listings/availability.tsx`
- `src/apps/web/src/features/listings/browse.tsx`
- `src/apps/web/src/features/listings/catalogue.ts`
- `src/apps/web/src/features/listings/composer.tsx`
- `src/apps/web/src/features/listings/draft.mjs`
- `src/apps/web/src/features/listings/gallery.tsx`
- `src/apps/web/src/features/listings/inbox.tsx`
- `src/apps/web/src/features/listings/pickup.ts`
- `src/apps/web/src/features/listings/portal-media.tsx`
- `src/apps/web/src/features/listings/portal-types.ts`
- `src/apps/web/src/features/listings/post-list.tsx`
- `src/apps/web/src/features/listings/save-button.tsx`
- `src/apps/web/src/features/listings/saved-items.tsx`
- `src/apps/web/src/features/listings/working-draft.ts`
- `src/apps/web/src/features/welcome/tilt-scene.tsx`

### API services, controllers and policies

- `src/apps/api/src/main.ts`
- `src/apps/api/src/modules/administration/community-data.ts`
- `src/apps/api/src/modules/administration/invitation-share.ts`
- `src/apps/api/src/modules/administration/notifications.ts`
- `src/apps/api/src/modules/administration/operations.controller.ts`
- `src/apps/api/src/modules/administration/operations.schema.ts`
- `src/apps/api/src/modules/administration/operations.service.ts`
- `src/apps/api/src/modules/identity/login.service.ts`
- `src/apps/api/src/modules/identity/profile.controller.ts`
- `src/apps/api/src/modules/identity/profile.schema.ts`
- `src/apps/api/src/modules/identity/registration.controller.ts`
- `src/apps/api/src/modules/identity/registration.schema.ts`
- `src/apps/api/src/modules/identity/registration.service.ts`
- `src/apps/api/src/modules/identity/staff-passkeys.ts`
- `src/apps/api/src/modules/listings/catalog.ts`
- `src/apps/api/src/modules/listings/compose-drafts.ts`
- `src/apps/api/src/modules/listings/coordination.schema.ts`
- `src/apps/api/src/modules/listings/coordination.ts`
- `src/apps/api/src/modules/listings/deal-exceptions.ts`
- `src/apps/api/src/modules/listings/handover.ts`
- `src/apps/api/src/modules/listings/media.ts`
- `src/apps/api/src/modules/listings/saved-items.ts`
- `src/apps/api/src/modules/listings/seller-access.ts`
- `src/apps/api/src/modules/listings/video.ts`

### Database migration and runner

- `src/database/migrations/001_core.sql`
- `src/database/migrations/002_resident_registration.sql`
- `src/database/migrations/003_marketplace_operations.sql`
- `src/database/migrations/004_community_portal.sql`
- `src/database/migrations/005_owner_signin.sql`
- `src/database/migrations/006_community_demo.sql`
- `src/database/migrations/007_listing_coordination.sql`
- `src/database/migrations/008_publishing_notifications.sql`
- `src/database/migrations/009_community_drafts.sql`
- `src/database/migrations/010_appointment_changes.sql`
- `src/database/migrations/011_handover.sql`
- `src/database/migrations/012_deal_exceptions.sql`
- `src/database/migrations/013_saved_items.sql`
- `src/database/migrations/014_listing_compose_drafts.sql`
- `src/database/migrations/015_global_marketplace.sql`
- `src/database/migrations/016_administrator_directory.sql`
- `src/database/migrations/017_staff_listings.sql`
- `src/database/run.mjs`
