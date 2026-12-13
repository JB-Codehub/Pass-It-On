# Implementation status

## Staff selling, community onboarding and profile

Migration 017, scoped staff seller authorization, the shared Add post dialog, community QR replacement checks and the standalone account profile were verified locally. The combined run passed lint, typecheck, production build, 25 unit and isolated PostgreSQL tests, and 20 Cucumber scenarios with 90 browser steps. The [repository audit](../audit/REPOSITORY_AUDIT.md) records evidence, remaining release blockers and the remediation backlog.

## Administrator directory and invitation form

The directory adds searchable profile cards, a role-aware invitation dialog, and community grant suspension, reactivation and revocation. The Admin and Users views preserve the selected page and community in the URL and share profile cards. Migration 016 supports versioned status changes and indexes session timestamps used for last sign-in. Super Admin status changes, resident lifecycle actions, and the wider moderation and audit work remain open.

The Vercel demo runs commit `bf93f4d` with migrations 015 and 016 applied to the isolated demo database. Lint, typecheck, build, 22 unit and PostgreSQL integration tests, and 18 Cucumber scenarios with 80 Playwright steps passed locally. The hosted browser check verified Super Admin and Community Admin sign-in, scoped administrator activation, tenant approval, and the Post & Sell journey from a photo-backed draft through publication, Marketplace display and withdrawal. Production recovery and release verification remain pending.

## Admin scope and Global marketplace

Implemented and verified locally. Super Admins can administer across communities. Community Admins retain scoped operations and can manage administrators and residents in their assigned communities. Sellers can opt published listings into a cross-community catalog for approved residents. Release approval and the hosted migration are pending. [Acceptance criteria and evidence](../audit/ADMIN_AND_GLOBAL_MARKETPLACE.md)
| Slice | Status | Next gate |
|---|---|---|
| Core domain validation | 18 unit tests passed | expand edge coverage |
| Admin/community/service lifecycle | starter source + Gherkin, unverified | DB/browser integration |
| Password/passkey registration | starter source, unverified | real browser and recovery tests |
| Category/listing/moderation | starter source + Gherkin, unverified | scoped integration, visual review |
| Inspection + badge | starter source + Gherkin, partial | consent decline, schedule, evidence, revocation, expiry policy |
| Chat, appointments, reservations, transactions | planned | implement transactional modules |
| Support, provider clearance, analytics, PWA | planned | implement and validate |
| Production | blocked | complete all critical gates |

## Local foundation verification, 2026-12-03

The table above records the separate starter snapshot. In this checkout the core SQL migration ran against local PostgreSQL. Three synthetic communities and five role definitions are present. The seed creates zero categories. A fresh isolated database passed one integration test applying migrations and seeds twice. Two draft-validation unit tests passed. Web lint, both TypeScript checks, and the Next.js and NestJS builds passed.

Three Cucumber scenarios with eight Playwright steps passed. They cover marketplace navigation and the free-item filter, giveaway draft preview and editing, and rendering all five reference pages at 360, 390, 768, 1024, 1440 and 1920 pixels without horizontal overflow. Thirty screenshots were captured. The API health endpoint returned OK. Live registration, access-controlled data, listing persistence, moderation, offline/error behavior and production release gates remain unverified.

## Invited resident registration, local verification

Implemented guest invitation resolution, password registration, pending membership status and the marketplace membership gate. Three unit tests and two isolated PostgreSQL integration tests passed across the current suite. Registration integration covers one remaining invitation use under concurrent submissions, idempotent replay, mismatched retries, duplicate phone rollback, expired invitations, client-supplied scope, suspended community and revoked sessions. Seven Cucumber scenarios and 19 Playwright steps passed, including four registration scenarios. The pending browser received HTTP 403 on the private marketplace. Captured six empty registration form screenshots at the design widths, with synthetic community names. Web lint, TypeScript checks and both builds passed. Staff approval UI, login, passkeys, recovery, approved terms and production security validation remain pending.

## Reorganized workspace and admin entry

The local portal runs from src/apps. The admin login browser scenario signs in with a local seeded administrator, creates a community, and issues a resident invitation. Web lint, both TypeScript checks, both builds, 3 unit tests, 2 isolated PostgreSQL integration tests, and 8 Cucumber scenarios (22 steps) passed. These results cover the local development flow. Production passkey ceremonies, the remaining portal sections, drag-and-drop media workflow, protected video delivery, and production administrator onboarding still require verification.

## Marketplace and admin preview

The live local workspace includes scoped catalog search, sorting, category and condition filters, desktop side navigation, mobile navigation, moderated listing media, community administration, providers, offers and announcements. Nine local login fixtures cover the five staff roles, three resident types and pending membership. Specialist role fixtures sign into their resident memberships. Dedicated verifier and moderator workflows remain pending. The preview has thirteen sample listings. Neon has five migrations and one active production owner. The previous owner was archived and access revoked in the same transaction. Production passkey enrollment and recovery verification remain pending.

## Community and resident-post demo

The local demo includes community cards and cover uploads, scoped settings and counts, approval modes, resident invitations with QR and shorter links, an administrator activation flow, resident status groups, and a post list with draft, submit, publish, reject, withdraw and archive states. Marketplace search supports category, condition, AED range and sorting. Migration 006 was applied to local PostgreSQL. Staff status editing and revocation UI, listing revision editing and verifier workflow, and transaction records remain open.

## Listing coordination and community invitations

Community management and QR settings are accessed from Community. Listing availability, negotiated offer ranges, participant text chat, inspection and pickup proposals, and seller-approved reservation holds use migration 007. Calendar rescheduling, no-show outcomes, attachments, disputes and completed handover remain separate workflows.

## Publishing and notifications

Providers, Services and Announcements each have a community-scoped list and add form. Service CRUD includes draft, activate, deactivate and archive. Announcements include draft, publication window, pinning, optional notice and archive. The in-app notification center records read state and preferences for announcements, chat, appointments and reservations. Push delivery and quiet hours remain planned. Migration 008 supports the demo. The GitHub CI and Vercel demo workflow are documented in the architecture guide.

## Login visibility control

The sign-in password is masked by default. A keyboard-accessible eye button inside the field toggles visibility while preserving the entered value. The hosted login was checked at 390 and 1440 pixels. The added browser scenario covers masking, keyboard reveal and hiding without submitting the login form.

## Community directory and storefront refresh

The compact community directory opens a shared form dialog, saves new communities as drafts, and exposes details and activation on their own screen. The posting form keeps its fields, uses a shared visual treatment, and can select a newly added category immediately. The hosted demo uses password-only staff sign-in.

## Reopenable resident links

The invitation dialog opens the QR and registration URL immediately after creation. Administrators can reopen these links from the community list, copy the URL, use the device share sheet, and download the QR. New links are derived with a dedicated server key and checked against the existing token hash. Previously issued hash-only links can still be redeemed while eligible. Issue a replacement to recover sharing from the admin UI.

## Listing revision editing

Approved residents can reopen their drafts and published listings in My posts, preserve or replace media, and edit the listing fields. Published edits become a new revision awaiting moderation. Active reservations block edits. The original versions remain available to audit processes.

## Appointment rescheduling

An appointment participant can propose a new time on an upcoming confirmed booking. The other participant can accept or decline it. The proposer can withdraw it. The original appointment remains confirmed until acceptance. The server rechecks availability, other bookings, and pickup reservation validity before moving the slot.

## Shared password controls

Login, resident registration and staff activation use the same inline password eye. The two registration fields start masked and toggle independently. Browser tests check keyboard access, field validation, and staff activation after toggling.

## Handover and transaction history

Buyers and sellers confirm free or cash handovers independently. Paid confirmations must match the frozen reservation amount. A first claim protects the reservation pending the other participant. Matching confirmations create one transaction and move the listing to sold. Residents review completed exchanges in Transactions. Dispute adjudication remains a separate workflow.

## Public welcome page

UX-01 replaces the root sign-in redirect with an editorial introduction, original 3D-rendered artwork, pointer-driven tilt, responsive section navigation, invitation guidance and direct sign-in. The welcome browser scenarios map to AC-UX-01-01 through AC-UX-01-04 and cover guest access, invite guidance, the private marketplace gate, viewport widths and reduced motion.

Local verification passed for lint, typecheck, build, 13 unit tests, 3 isolated PostgreSQL integration tests, and 13 Cucumber scenarios with 56 steps. Desktop and mobile visuals were reviewed at 1440px and 390px, and the browser suite checks six widths from 360px to 1920px.

## Missed pickups and handover disputes

Migration 012 links new pickups to their reservations and records missed outcomes, disputes, escalation and staff decisions. Participants can report a missed pickup after its slot ends or dispute an active reservation. Transactions displays the resulting status. Deal Oversight shows authorized case details and recent messages from before the report, with audited release and escalation. No file attachments are collected. Pickup records predating the migration can be marked missed without changing an unlinked reservation.

Coverage maps to FRM-029, FRM-033, AC-UX-15-02, AC-UX-16-02, AC-UX-33-02/03 and AC-TXN-002. It includes early and duplicate reports, cross-community denial, protected expiry, scoped evidence, stale staff decisions, escalation, releasing without settlement and opening a new reservation after release.

Local verification passed for lint, typecheck, build, 15 unit tests, 3 isolated PostgreSQL integration tests, and 14 Cucumber scenarios with 65 steps. The deal review passed at 390px and 1440px. Hosted release awaits owner approval.

## Screen gallery and inline feedback

The [screen gallery](../14-screen-gallery/README.md) records the current local application and the five synthetic design references at desktop and mobile sizes. Each row identifies the actual route, tab, dialog or workflow state. Captures use an isolated local database with synthetic data. QR codes and invitation URLs are masked.

Sign-in errors, temporary rate-limit warnings and key workspace failure states use labelled inline feedback. Sign-in preserves field values and keeps its submit button in place after a failure. Marketplace, chat, transactions and notification lists preserve their last loaded content if a refresh fails. The mobile invitation dialog keeps the QR code inside its frame, and invitation actions move below the details on narrow screens.

Verified 108 linked JPEGs for 54 screens and states at 1440px and 390px. The gallery checks for horizontal overflow and confirms that the invitation QR fits the dialog. Lint, typecheck, build, 15 unit tests, 3 PostgreSQL integration tests and 15 Cucumber scenarios with 68 steps passed on the local verification runs.

## Saved Items

Migration 013 persists personal bookmarks. Approved residents can use the heart on marketplace cards and listing details and reopen their collection from /saved or the resident menu. An unavailable listing remains removable and its private content is hidden. The screen gallery includes both collection states at 390px and 1440px.

Verification for AC-UX-12-01 through AC-UX-12-04 passed locally with lint, typecheck, build, 16 unit tests, 3 isolated PostgreSQL integration tests and 15 Cucumber scenarios with 69 steps. The last browser check covered saving, reloading the collection, opening the listing and removing the bookmark. Database checks covered repeat requests, cross-community scope, revoked memberships and withdrawn listing data.

P0 progress estimate is 12 of 22 workstreams, about 55%. Each workstream counts once when its core demo flow works. Saved Items adds one workstream to the previous 11 of 22 baseline. The hosted demo is on the earlier release and production readiness has separate gates.

## Shared dropdown design

All existing single-select fields share an accessible trigger style. Supported browsers also render the themed CSS picker with hover transitions, a selected checkmark, keyboard focus and reduced-motion support. Other browsers keep the native option menu. Verified with keyboard, touch, high-contrast and marketplace submission checks, including the live mobile marketplace sort.

## Post & Sell refinements

Migration 014 adds private working drafts, including partial fields, recoverable media, version checks, and atomic closure when the listing is saved or submitted. My posts shows working drafts. The composer offers a shared availability calendar with disabled past dates and times, hidden horizontal scrollbar tracks, inline category matching, and footer submission with a confirmation toast. These changes refine the existing listing workstream.

## Public welcome refinements

UX-01 uses an editorial landing layout with original UAE neighbourhood photography. Landing styles are scoped away from the resident portal. The trust cards stack their copy on narrow screens and use light text on the forest background. Mobile navigation restores scroll to the selected section after closing. Recognized section links survive the sign-in flow for approved residents and are covered by the portal behavior test. Staff and pending residents retain their existing destinations. See [UX-01](../pages/UX-01_WELCOME.md) for the routing rules and image prompts.

Local verification passed lint, type checking, the workspace build, 20 unit and isolated PostgreSQL integration tests, and 16 Cucumber scenarios with 74 steps. Chromium checks covered six widths from 360 to 1920 pixels. The trust section's eyebrow and introductory text measured 5.27:1 and 6.32:1 against the forest background.

The HD artwork refresh adds a branded neighbour-to-neighbour handover and a pre-loved furniture photograph. The artwork scenario for AC-UX-01-04 checks that the handover loads and that photo hover motion respects the browser's reduced-motion preference. The hosted demo has three synthetic role accounts scoped to its dedicated database and its own example community. Credential material is kept outside tracked files.

The Vercel demo API and web projects were released on December 7, 2026. Migrations 012 through 014 ran on the dedicated demo database. HTTPS browser checks verified that the Super Admin reaches platform administration, the Community Admin reaches only the synthetic community, and the tenant reaches the marketplace and is denied admin access.

The welcome photo refresh replaces the Chapter 5 courtyard, all four offers, and all six Practical Help illustrations. Sign-in uses a bin-free edit of the original courtyard with a smaller Pass It On mark printed on the handover box. The artwork fills the desktop panel and uses a shorter crop on mobile.

## PWA installation

The root layout now links the existing manifest and Apple touch icon. Chromium discovers the same installable app on welcome and sign-in, and the installed app launches at the welcome page in standalone mode. AC-PWA-001 covers the manifest and icon checks. Offline support is tracked in UX-76.

## MVP database bootstrap

The owner-approved reset command replaces application records in either explicitly confirmed Neon database with one administrator, one MVP community and 50 approved categories. The migration history and role definitions are preserved. AC-DB-MVP-001 verifies fresh bootstrap counts, production setup-code validation and safe refusal on an unexpected schema. Prettier checks cover the reset, seed catalog and integration test.
