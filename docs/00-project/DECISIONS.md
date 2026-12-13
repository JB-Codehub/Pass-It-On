# Decisions and supersession register

| ID | Decision | Status |
|---|---|---|
| D01 | Invitation-only resident community; no public feed or community discovery | retained |
| D02 | Register with name, phone, password, confirm password, minimal membership information and invitation. Phone + password sign-in replaces OTP-only MVP. | user requested |
| D03 | Offer WebAuthn passkey enrollment in registration completion and Security page; persistent server session avoids repeated sign-in; password fallback for residents. Device passkey stores public credential on server, not fingerprint/face. | user requested; optional resident enrollment recommended |
| D04 | No SMS OTP in initial MVP unless separately approved; phone possession not verified. Staff passkey requirement, recovery policy and session expiry must be reviewed. | proposed safety baseline |
| D05 | Categories are user-created suggestions and regulated by admins; no predefined category seed list; scoped normalized unique names; pending category may be used for draft only. | user requested |
| D06 | Simple item form: photo, title, category, condition, description, price mode/amount, optional collect-by. Description carries additional details; no category-specific inputs. Quantity one. | user requested + retained MVP |
| D07 | Admin can choose physical verification based on category/risk; independent assigned product verifier inspects with seller consent and submits checklist; admin grants revision-bound badge. Not the broker verifier role. | user requested; final admin authorization recommended |
| D08 | Admin, community, service: create/list/edit/change status/delete in Cucumber + Playwright. Delete is revoke/archive, not hard delete. | user requested + integrity recommendation |
| D09 | Every resident post goes to admin review initially; approve, reject or assign inspection. Automatic moderation deferred until rules approved. | user requested |
| D10 | Service catalogue admin managed, quote/enquire only, no direct external provider account or payment. | retained; simplified service form proposed |
| D11 | Cash/free handover mutually confirmed; no escrow or platform-held funds. Appointments and reservation independent. | retained |
| D12 | Monorepo Next.js/NestJS/PostgreSQL, no Docker needed; hosted dev/test DB; Cucumber runner calls Playwright, not duplicate E2E runner. | retained/proposed |
| D13 | Sand/forest editorial lifestyle design for residents, operational tables/queues for staff. | proposed |
| D14 | No required custom category checklist fields in resident listing. Admin-selected generic checks with optional inspection-specific instructions, evidence private. | proposed interpretation |

## Open decisions
Password recovery and staff recovery ceremony; production session idle/absolute TTL; whether to require passkey enrollment for all residents; independent phone ownership verification; community administrator invitation delivery; permitted inspection types/qualification/liability; evidence retention; badge duration; category retirement impact; audit retention; provider compliance; feature limits; exact platform screens and source design images. Do not claim these finalized. Starter defaults (7-day session, 30-day badge) are provisional. Do not store passwords or confirmPassword beyond validation; no hardcoded default passwords.

## Reference foundation implementation

Local design routes use only the supplied synthetic fixtures under /reference. Approved categories, authenticated feeds, staff queues, and listing submission belong to their owning feature branches. Demo listing and service fixtures remain outside the relational seed because they lack approved category and provider records. The core migration uses PostgreSQL's built-in UUID generation and explicitly rejects missing paid service amounts. Later target entities require their own reviewed migrations.

## Invited resident registration

Registration derives community scope from the resident invitation. The invitation row lock, account, pending membership, redemption, session and usage counter share one transaction. A per-form request UUID identifies retries within an invitation. Recovering the original session requires matching registration fields, password, invitation, request key and a live session. The local session duration uses the provisional seven-day default. FRM-001 lists terms acceptance as a target; approved terms and versioned acceptance remain open. Staff registration and optional WebAuthn enrollment are separate slices.

## Admin portal environment

The supplied Neon passiton database is production. Migrations 001 through 003 were applied. Development bootstrap credentials and BDD data belong to the isolated local PostgreSQL environment. Creating a community assigns its creator an explicit community admin grant in the same transaction. The local admin browser test covers sign-in, community creation and invitation issuance.

## Owner handover and preview fixtures

Owner-authorized production handover archives the former owner and revokes sessions, grants and passkeys transactionally. A private setup code protects the new owner’s first passkey enrollment. Username login is an alias for the existing phone and password flow. Synthetic role accounts and product photography fixtures are restricted to the loopback development database.

## Community demo approval rules

Manual review is the default for new communities and existing data. Member auto-approval is invitation-only. Hybrid member approval auto-approves single-use invitations. Hybrid post approval publishes listings in the selected active category at or below the configured AED limit. Other listings enter manual review. The listing form presents new category requests inline and staff still approve each category. Top searches rank queries submitted in the current storefront session. Community activity reports sold items from listing status. Transaction records follow the separate handover workflow.

## Listing coordination and QR demo

Seller availability is an optional listing window with an optional collection deadline. Negotiable reservation offers are bounded to 90–110% of asking price and rounded inward to AED fils. Inspection appointments can be proposed before reservation. Pickup appointments require an active reservation through the end of the appointment. Seller confirmation creates a hold of up to 24 hours ending no later than the collection deadline. Chat is text-only and participant-scoped. Resident QR links encode the same time-limited invitation URL used for registration.

## Community and post redesign

New communities start as drafts. Platform administrators save the existing fields in a modal and activate the draft when it is ready for resident invitations. This supersedes the immediate-activation behavior of FRM-005. Category additions become active immediately within the current community, superseding the approval queue in D05. Previously pending categories become active. Staff can be added by name and phone, with an activation link for new identities or a scoped grant for existing active accounts. Password-only staff access is enabled on the isolated hosted demo. Production staff still use passkeys.

## Public welcome page

The root route presents Pass It On before sign-in. Static editorial artwork and product descriptions are public. Joining continues through an invitation link or QR code distributed by the community administrator, and listings remain restricted to approved residents as required by D01. Pointer-driven perspective and scroll motion respect the visitor’s reduced-motion setting.

## Missed pickups and handover disputes

A confirmed pickup can be reported missed by either participant once its slot has ended. A report may release only the pickup's linked reservation and only if no claim, open dispute, or later confirmed pickup protects the hold. Older appointments with no reservation link can record the outcome without changing inventory.

An active reservation with an open or escalated dispute remains protected. A scoped community administrator can release or escalate an open case. A platform administrator can release an escalated case. A staff member who is a participant in the exchange cannot review the case. A release cancels the reservation, records the reason and sends both participants an update without creating a completed transaction.

## Saved items

Bookmarks belong to one resident and community and follow the listing across published revisions. Saving is idempotent. Removing archives the bookmark so a repeat save can reactivate it. Ineligible listings keep a removable placeholder with no private listing details or media. An approved membership is required for every read and change.

## Approved MVP category seed

The owner approved a one-time reset of `passiton` and `passiton_demo` and supplied 50 categories for a single MVP community. The reset preserves the schema and role definitions. It creates one platform administrator identity per database and gives that identity the usual scoped admin grant for the community it bootstraps. Production retains passkey enrollment with a private setup code. The ten headings organize the seed catalog. Categories stay community-scoped, and new communities follow the existing category workflow.

## Administrator scope and Global marketplace

Super Admin can administer any community. Community Admins may add Community Admins and manage residents in the communities where they have an active grant. Existing scoped duties continue. An unused staff invitation stops working if the issuer loses the authority to invite.

An approved seller may opt in to Global marketplace from Post & Sell. Existing listings remain community-only. Approved residents can browse published opt-in listings from active communities, including their listing media. Guest and pending resident access remain restricted. Cross-community browsing does not change saved items, chat, reservation, or appointment permissions.

## Administrator invitations and access changes

A Super Admin can invite a platform administrator or an administrator for an active community. A Community Admin can invite only a Community Admin for an active community they manage. The invitation's server-side scope determines the grant. Staff set their own passwords, and existing accounts retain their profile details. Versioned status actions apply to Community Admin grants. The directory displays the latest recorded authenticated session as the last sign-in.

## Staff-authored listings

An active Community Admin may sell in a community they administer. A Super Admin may sell in any active community. Staff use their own identity and the shared composer. The server marks new staff listings and records automatic approval when submitted or revised. Existing resident listings retain their moderation rules. Buyers still need an approved community membership to start a conversation. Staff with no resident membership can participate only as the seller of their own staff listing, while their grant remains active.

## Profile settings and QR lifecycle

Authenticated users can update their own display name and profile photo. Password changes require the current password and a confirmed replacement, revoke other sessions, and are distinct from recovery. Eligible staff sessions are still required for staff password changes. The community QR lifecycle keeps revoked links in history, reopens the same token for a live invitation, and issues a distinct token on replacement.
