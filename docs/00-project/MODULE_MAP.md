# Module map

- [identity](../features/identity/FEATURE.md): Invite registration, password confirmation, passkey enrollment, persistent sessions, staff privilege gate; recovery planned.
- [communities](../features/communities/FEATURE.md): Create, list, edit, suspend, reactivate, archive. Unique slug, dependent-state policy and history.
- [administration](../features/administration/FEATURE.md): Invite or reuse identity, scoped role grant, list, edit role, suspend/reactivate, revoke. Audit and deny privilege escalation.
- [memberships](../features/memberships/FEATURE.md): Invitation capacity and pending membership; approve/reject/suspend; household collisions advisory; never authorize pending.
- [categories](../features/categories/FEATURE.md): User suggests name, staff creates/approves/renames/rejects/archives; no preset categories. Scoped uniqueness and active publication gate.
- [listings](../features/listings/FEATURE.md): Minimal data and photos; draft → pending review → published or verification pending/rejected; edit revision, withdraw/archive; no extra category fields.
- [product-verification](../features/product-verification/FEATURE.md): Admin chooses independent verifier and checklist based on item/category; seller consent, inspection report, admin decision; badge limited to revision and validity. No warranties; evidence private. Scheduling/evidence/decline/reassign/revoke policy planned.
- [services](../features/services/FEATURE.md): Staff creates draft title/provider/category/description/pricing; list/edit/activate/deactivate/archive; provider clearance production gate; enquiry routed to handler planned.
- [messaging](../features/messaging/FEATURE.md): Participants only; durable conversation and structured offers; dedup; private media; websocket after commit.
- [appointments](../features/appointments/FEATURE.md): Propose/confirm/reschedule/cancel/no-show; inspection or pickup; no cross-community overlap; inspection does not reserve.
- [reservations-transactions](../features/reservations-transactions/FEATURE.md): One hold, agreed amount and revision, independent handover, disputes freeze, cash/free confirmation; GMV distinct.
- [providers-broker](../features/providers-broker/FEATURE.md): Authorized provider checks, manual intake, consent per material and scope, exact revision review, withdrawal.
- [support-notifications](../features/support-notifications/FEATURE.md): Scoped support, abuse reports, safe notifications, outbox dedup and audit.
- [profile-pwa](../features/profile-pwa/FEATURE.md): Privacy preferences, availability, membership exit, secure shell-only cache, accessible navigation.
- [analytics-governance](../features/analytics-governance/FEATURE.md): Actual counts, no fabricated KPIs, guideline versions, authorized audit, P1 notices and reports.

Build identity → communities/staff → invitations/memberships → categories → services/listings/moderation → verification → messages/appointments/deals → support/reporting/PWA. Split starter catch-all into owning modules.
