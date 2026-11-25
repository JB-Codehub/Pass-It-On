# Pass It On — Business requirements

**Version:** 1.0 | **Date:** 25 November 2026 | **Status:** Working baseline — owner review required

## Vision
Pass It On is a community marketplace PWA that enables residents to discover listings, communicate and arrange exchanges or purchases within a community. Working tagline: Good things, another chapter.

## Objectives
- Enable community administration and controlled resident onboarding.
- Support marketplace discovery, moderation, messaging and coordinated handover.
- Build a maintainable application with replaceable infrastructure providers.
- Deliver incrementally through owner-led hands-on development.

## Scope baseline
| Capability | Planned scope |
|---|---|
| Administration | Community creation, configuration, admin assignment, activation and suspension, audit history |
| Membership | Invitations/QR, phone OTP, profiles, approval, switching, renewal and suspension |
| Marketplace | Categories, attributes, media, listings and revisions, moderation, feed, search, favorites |
| Communication | Private conversations, persistence, unread messages, reconnect recovery, availability |
| Transactions | Offers/counteroffers, appointments, reservation, cash/handover confirmation, expiry, cancellation, disputes |
| Operations | Notifications, support, reports, community dashboard, analytics |
| Commercial | External providers, broker verification, reuse permissions, moderation, enquiries, service requests |

## Proposed delivery boundary
Build administration, membership, marketplace, messaging and transactions before commercial features. Exact MVP launch boundary requires owner approval; operations needed for safe launch should not be deferred automatically.

## Stakeholders
Super Admin, Community Admin, Resident (buyer/seller roles in a transaction), external provider/broker. Support and moderation responsibilities require role assignment.

## Success measures (proposed, targets pending)
Resident onboarding completion, moderation turnaround, listing-to-deal conversion, handover completion, support response time and cross-tenant authorization test results.

## Open product decisions
Eligibility and proof of residency; geography and community definition; sale/donation/exchange types; payment rules; prohibited items; moderation policy; appointment/expiry windows; dispute authority; commercial monetization; retention and privacy obligations. The source does not contain approved detailed policies.
