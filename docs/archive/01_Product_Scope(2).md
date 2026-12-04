# Product scope & requirements

Product requirements document (PRD)

Good things, another chapter.  |  MVP baseline  |  Draft for implementation review

## 1. Product definition

Pass It On is an invitation-only, community-managed marketplace for Dubai residential communities. Residents buy, sell or give away new and pre-loved items. Community administrators publish authorized external offers, services and broker submissions. Transactions are coordinated in private conversations and settled directly in cash; Pass It On does not collect or hold resident funds.

Metadata title: Pass It On | Good things, another chapter.
Metadata description: Discover pre-loved finds. Book through our team, with payment arranged personally.

## 2. Problems and measurable outcomes

| Problem | Product response | Success measure |

| --- | --- | --- |

| WhatsApp posts disappear | Searchable listings with deadlines and status | Time to find an item |

| Unverified strangers and exposed phone numbers | Invitation-based membership and private messaging | Approved membership and abuse reports |

| Moving-out deadlines | Urgency, pickup windows and reservation expiry | Urgent sales completed before deadline |

| Ghosting and uncertain sales | Reminders, mutual handover confirmation and no-show reporting | Confirmed conversion and unresolved rate |

| Admin workload | Code-based automatic approval and shared support inbox | Auto-approval rate and review turnaround |

| Unstructured provider offers | Manual WhatsApp intake and verified profiles | Offer enquiries and service demand |

## 3. Scope and release boundaries

| Priority | Scope |

| --- | --- |

| P0 — launch | Invitation QR/link; OTP; resident verification; RBAC; dynamic categories; listing/media; manual and automated moderation; search/saved; private real-time chat; seller hours; offers; collection appointments; reservations; cash confirmation; admin support; privacy masking; reporting; guidelines; notifications; PWA. |

| P0 — admin managed | Manual WhatsApp intake; external provider profiles; community offers; provider enquiries. Property and regulated commercial posts only after compliance approval and feature enablement. |

| P1 — next | Live-chat appointment booking, moving-out bundles, community announcements, enhanced attachments, service assistance requests and quotations, richer calendar. |

| P2 — later | Provider accounts, payment gateway, service fee settlement, cross-community access policy, AI-assisted extraction, visual rule builder, multi-instance messaging. |

| Excluded from MVP | Escrow, online checkout, platform-held cash, public community discovery, automated WhatsApp group scraping, delivery fleet, native apps, microservices and complex AI. |

## 4. Actors and roles

| Actor | Scope / authority |

| --- | --- |

| Super Admin | Create communities; assign admins; global policy and categories; escalations; cross-community analytics subject to access controls. |

| Community Admin | Assigned communities only: invite/verify residents; moderate posts; configure predefined rules; manage providers, notices, guidelines, offers, support and reports. |

| Community Broker Verifier | Assigned community and authorized source groups. Contact the broker manually, record permission for the selected text and photos, check evidence and submit a public-facing draft for Community Admin approval. Publication and formal provider verification remain with the assigned Community Admin. |

| Moderator (optional) | Delegated review and reporting only; no unrestricted personal data access. |

| Resident | Approved member: browse, save, sell, message, negotiate, reserve, schedule, confirm own transactions and report issues. |

| Tenant / owner / household member | Resident profile classification, not a separate authorization role. Buyer and seller are deal-level roles. |

| Broker / merchant / service provider | External profile without login in MVP; submit authorized materials to admin. |

| Guest | Landing, invitation redemption and login only; cannot browse private feed. |

The [role and page acceptance catalogue](04_Role_Page_Acceptance.md) extends this baseline with the owner-described verifier workflow and reviewable failure cases.

## 5. Permission and privacy model

| Action | Authorized actor |

| --- | --- |

| Create community / global restrictions | Super Admin only |

| Invite and approve membership | Assigned Community Admin or authorized platform staff |

| Publish own listing | Resident submits; system or admin approves |

| Configure approval rules | Community Admin within own community; global policy cannot be overridden |

| View conversations | Participants; support admins only for assigned or authorized cases |

| Confirm cash / handover | Each authenticated deal participant confirms independently |

| Reveal sensitive values | Own user or explicitly authorized admin; other residents never receive private contact data |

| Resolve disputes | Assigned Community Admin; escalate to Super Admin |

| Publish notices and guidelines | Authorized admin; platform rules maintained by Super Admin |

## 6. Core business policies

Invitation links contain an opaque random token associated with a community, not a client-trusted encoded ID. OTP proves phone control, not residency. Membership approval is required unless a trusted resident-specific invitation satisfies policy, and applicants must complete resident profile onboarding (name, resident type, building/unit, terms) before entering pending review. Applicants whose membership is pending, rejected, expired or suspended cannot enter the private community feed. Admin approval surfaces unit-collision warnings when another active, pending or suspended membership exists for the same building and unit. No community selection during joining; existing approved memberships may be switched only when a resident holds multiple approved communities.

One physical item or indivisible bundle per listing in MVP. Dynamic categories and optional JSON attributes are administered, with Other as fallback. Product, offer, property and service are distinct listing types; urgency and giveaway are product attributes. Listing, moderation, conversation, offer, appointment, deal and payment states are independent. Open offers and proposed deals tied to an edited listing revision are invalidated when a new price or material revision is published.

Allow questions at any time, show seller preferred chat hours, and mute non-urgent alerts outside them; do not display direct phone/call controls or default to live online presence. Live chat appointments are distinct from collection availability (P1). Inspection does not reserve an item; if another buyer secures a reservation, conflicting pending inspections are automatically cancelled and affected buyers notified. Reservations require atomic locking, capped to one active pending proposal per conversation. Mutual confirmations record reported cash settlement, not independently verified payment. Neither party may unilaterally cancel or mark a listing externally sold once a counterparty confirmation is submitted or after an active pickup claim without mutual closure or admin dispute resolution. An authorized admin may resolve a contested `DISPUTED` deal by releasing the listing (`DISPUTED -> CANCELLED`) with an audited reason, never by fabricating cash confirmation. No-show, external sale, disputed and unconfirmed outcomes are separate.

Community Support is pinned in Inbox; persistent thread per resident/community, with separate support cases, assignments, private notes and escalation. Phone, unit and financial summaries are masked; listing prices and active negotiation prices remain visible to authorized audiences. Sensitive reveal is audited for administrators, and admin/platform staff must authenticate with stronger MFA (TOTP/passkey) in addition to OTP. Suspension or user blocking immediately revokes active real-time socket room access rather than waiting for reconnect. Residents must be able to change their verified phone number, leave a community (cleaning up open listings/holds), or request account deletion/anonymisation while preserving mandatory deal and audit records.

## 7. Commercial model and launch gates

Initial revenue hypothesis: community subscriptions or paid value-added services later. Collect interest in moving, packing, dismantling and cleaning; keep product payments direct. Future provider fees, platform fees and tax are tracked separately. Validate local licensing, property advertisement authorization, provider verification, privacy obligations, cash/service arrangements and WhatsApp content permission before launch. This is a product specification, not a legal determination.

## 8. Non-functional requirements

| Area | Baseline |

| --- | --- |

| Security | TLS; secure sessions; OTP throttling; community-scoped authorization; audit; least privilege; private storage; malware/file validation. |

| Performance | Cursor pagination; thumbnail-first feed; avoid large video autoplay; target simple posting under 60 seconds excluding upload/review. |

| Reliability | Atomic reservation, idempotent actions and jobs, transactional outbox, reconnect recovery, backups and restore testing. |

| Accessibility | Keyboard navigation, visible focus, contrast, labelled fields, 44px touch targets, status text rather than color alone. |

| Privacy | No public phone/unit; short-lived signed media; retention and deletion policies; no sensitive service-worker caching. |

| Operations | Structured logs without secrets; metrics for errors, latency, failed jobs, support backlog and moderation. |

## 9. Delivery and acceptance

Build vertical slices: (1) community and OTP; (2) posting, media and moderation; (3) inbox and deal lifecycle; (4) support, privacy, analytics and launch hardening. Pilot one community. Acceptance requires isolation tests, invitation expiry, media authorization, auto-approval fail-safe, two-buyer reservation race, reconnect recovery, dual confirmation, no-show handling and responsive PWA testing.

Open decisions: OTP provider, hosting budget, legal approval gates, retention periods, exact community verification evidence, moderation thresholds and support SLA. Suggested durations and sample prices are illustrative.
