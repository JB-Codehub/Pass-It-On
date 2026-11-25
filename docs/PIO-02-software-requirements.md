# Pass It On — Software requirements

**Version:** 1.0 | **Date:** 25 November 2026 | **Status:** Working baseline — owner review required

## Functional requirements baseline
Each row identifies a capability in the source roadmap. Acceptance checks are proposed for implementation review, not signed-off policy.

| ID | Requirement | Proposed acceptance check |
|---|---|---|
| FR-01 | Super Admin creates/configures communities and assigns admins | Authorized creation persists; unauthorized creation rejected |
| FR-02 | Activate/suspend community and maintain audit history | State changes auditable; suspension policy applied |
| FR-03 | Generate invitation and QR; authenticate by phone OTP | Invalid/expired invitation and invalid OTP handled safely |
| FR-04 | Resident profile and membership approval/renewal/suspension | Membership state persists; cross-community access denied |
| FR-05 | Community switching | Active community membership validated on server |
| FR-06 | Create listings, attach media and manage revisions | Valid listing persisted; invalid input rejected |
| FR-07 | Manual moderation | Authorized moderator can decide; decision recorded |
| FR-08 | Marketplace feed, search, filters and favorites | Only eligible listings returned; favorites scoped to user |
| FR-09 | Private messaging and unread status | Only participants receive messages; reconnect retrieves missed messages |
| FR-10 | Offers and counteroffers | Only eligible participants can act; history retained |
| FR-11 | Appointment and reservation locking | Concurrent incompatible reservations cannot both succeed |
| FR-12 | Cash and handover confirmation, expiry and cancellation | Invalid state transitions rejected; retry does not duplicate effects |
| FR-13 | Dispute handling | Eligible participant can open case; access restricted |
| FR-14 | Notifications, reports, support and analytics | Authorized dashboard and notification delivery tested |
| FR-15 | Commercial provider verification and enquiries | Verification and moderation restrictions enforced |

## Proposed workflow sketches
- Onboarding: invitation → OTP → application user mapping → profile → membership decision → eligible community access.
- Listing: draft → submission → moderation decision → publication → reservation/closure. Exact revision and rejection rules pending.
- Deal: offer/counteroffer → acceptance → reservation/appointment → handover and cash confirmation → completion; alternative cancellation, expiry and dispute paths. Exact sequencing and confirmation authority pending.
- Messaging: conversation authorization → persist message → emit event → update unread state → reconnect recovery.

## Proposed role boundaries
Super Admin: platform administration. Community Admin: assigned community only. Resident: eligible community resources, own listings and participant-only transactions. External provider: explicitly granted commercial capabilities. Deny by default; ownership, membership and resource status checked independently of role.

## Nonfunctional requirements (proposed)
Responsive PWA; server-side validation; tenant isolation; reliable transactions; structured logs without secrets; recoverable migrations; health checks; automated regression tests; documented API. Quantitative latency, availability, retention, RPO/RTO and accessibility targets are pending.
