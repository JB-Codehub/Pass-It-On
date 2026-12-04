# Role and page acceptance catalogue

Owner-review specification. Use with the [database integrity contract](05_Data_Integrity.md), the [original diagrams and page inventory](02_Workflows_and_Pages.md) and the [Super Admin specification](../design/super-admin/README.md). [Browse the web page images](../design/role-workflows/gallery.html). One screen can serve several routes or states. Field examples are synthetic. Routes introduced for the verifier and delegated moderator are proposed.

## Role boundaries

The guest can see only landing, invitation and authentication. A pending applicant can complete onboarding and contact membership support. Tenant, owner and household member are resident classifications. Buyer and seller are determined separately for each deal. Community staff need a scoped active grant. Super Admin oversees communities and escalated cases. An external broker has no MVP login or marketplace access; their contact and withdrawal are recorded by authorized staff. A broker and a verifier are separate people. An optional delegated moderator can send findings only within delegated permissions. Community Admin formally verifies providers and approves their posts.

## Shared rules and acceptance

Every state-changing command rechecks identity, community, permission, ownership or participation, expected version and expiry on the server. Derive actor and scope from the authorized session and resource. Direct links, media downloads and socket subscriptions obey the same rules as pages. Financial summaries and contacts start masked. A reveal needs authorization and, for staff, a reason and audit. Distinguish empty, forbidden, loading, expired, offline and failed requests. Preserve safe draft input on recoverable errors. Never queue sensitive offline actions for blind replay. The app shell alone is cached; clear private state on logout or membership loss. Keyboard focus, labelled controls, status text and 44px touch targets apply throughout. Display Dubai-local times and store instants in UTC.

**Read each page as an acceptance scenario:** Given the stated role has an active grant or membership (or an eligible public entry route), when the user takes the named action with valid fields, the primary outcome below must occur. Repeat with the listed failure condition. A denied or failed mutation leaves no partial business record or success notification. Notifications below describe direction and eligibility; actual SMS, sensitive push text and automatic external WhatsApp posting are outside these flows.

## Super Admin

The [17 platform screens and their page-level cases](../design/super-admin/README.md) cover authentication, communities, role grants, governance, oversight, settings, analytics, escalation and audit. Read platform authority together with the local handoff below. A platform staff identity cannot confirm another person's handover. Role grant and policy changes use the same audit, retry and concurrency rules as scoped commands.

## Guest and resident

### UX-01 · Welcome

**Route** `/` · [Desktop image](../design/role-workflows/screens/ux-01-welcome.png)

| Page fields or controls | Action and outcome |
| --- | --- |
| Community access · Returning resident | **Sign in.** Use invite or sign in. Guests see public brand information only. |

**Edge case and recovery.** A shared listing link requires membership before returning to its destination.

**Notification.** None.

### UX-02 · Community invitation

**Route** `/join/[token]` · [Desktop image](../design/role-workflows/screens/ux-02-community-invitation.png)

| Page fields or controls | Action and outcome |
| --- | --- |
| Community · Invitation · Access | **Continue to join.** Resolve the opaque invitation and show the community read-only. |

**Edge case and recovery.** Reject expired, exhausted, revoked or wrong-phone invitations; concurrent last-use redemption admits only one eligible person.

**Notification.** Show recovery through the issuer.

### UX-03 · Phone sign-in

**Route** `/login` · [Desktop image](../design/role-workflows/screens/ux-03-phone-sign-in.png)

| Page fields or controls | Action and outcome |
| --- | --- |
| Country code · Phone number | **Request code.** Normalize phone number; issue a short-lived phone-only SMS OTP challenge with resend cooldown. |

**Edge case and recovery.** Rate-limit by phone and source; use the same public response for unknown accounts. Never display the code.

**Notification.** Authentication channel only; mock OTP in development.

### UX-04 · Verify phone

**Route** `/verify` · [Desktop image](../design/role-workflows/screens/ux-04-verify-phone.png)

| Page fields or controls | Action and outcome |
| --- | --- |
| Phone · Verification code · Resend | **Verify.** Consume a valid challenge once and continue onboarding or restore an authorized session. |

**Edge case and recovery.** Expiry, replay, too many attempts or a superseded code requires a fresh challenge; no membership is granted by OTP.

**Notification.** Generic challenge result to the applicant.

### UX-05 · Resident profile setup

**Route** `/onboarding` · [Desktop image](../design/role-workflows/screens/ux-05-resident-profile-setup.png)

| Page fields or controls | Action and outcome |
| --- | --- |
| Name · Resident type · Building and unit · Email and move-out date · Terms | **Submit application.** Validate membership details and record terms version for the invited community. |

**Edge case and recovery.** Repeat submit reopens the existing application. A changed invitation or terms version is revalidated.

**Notification.** Local admin receives pending application.

### UX-06 · Membership status

**Route** `/pending` · [Desktop image](../design/role-workflows/screens/ux-06-membership-status.png)

| Page fields or controls | Action and outcome |
| --- | --- |
| Community · Application · Support | **View status.** Read approval or resident-safe rejection reason; approved members enter the community. No "Go to Home" shortcut while pending. |

**Edge case and recovery.** Suspended, expired or pending members cannot browse the private feed even from a saved link. Offer restricted membership support and resubmission when rejected.

**Notification.** Decision to applicant; no evidence in alert.

### UX-07 · Home

**Route** `/marketplace/home` · [Desktop image](../design/role-workflows/screens/ux-07-home.png)

| Page fields or controls | Action and outcome |
| --- | --- |
| Community · Latest listings · Upcoming activity | **Browse marketplace.** See urgent and latest items, updates, offers and own activities; switch among approved memberships. |

**Edge case and recovery.** Membership loss clears scoped caches; empty communities show a first-listing action.

**Notification.** Respect quiet hours and opt-in settings.

### UX-08 · Marketplace

**Route** `/marketplace` · [Desktop image](../design/role-workflows/screens/ux-08-marketplace.png)

| Page fields or controls | Action and outcome |
| --- | --- |
| Search · Price · Category · Condition and urgency · Availability | **Apply filters.** Filter, sort, paginate and save published items in the active community. |

**Edge case and recovery.** Revalidate on card open; no stale private listing when withdrawn. Empty results allow clearing filters.

**Notification.** None on browsing.

### UX-09 · Listing detail

**Route** `/listing/[id]` · [Desktop image](../design/role-workflows/screens/ux-09-listing-detail.png)

| Page fields or controls | Action and outcome |
| --- | --- |
| Item · Price · Condition · Seller · Pickup window | **Ask seller.** Inspect gallery, attributes, deadline and seller chat hours; ask, offer, request appointment, reserve or report. |

**Edge case and recovery.** Own item cannot be reserved. Another buyer’s active hold suppresses reserve. Precise pickup details remain private.

**Notification.** Only after a committed enquiry or proposal.

### UX-10 · Sell or edit

**Route** `/sell · /listing/[id]/edit` · [Desktop image](../design/role-workflows/screens/ux-10-sell-or-edit.png)

| Page fields or controls | Action and outcome |
| --- | --- |
| Title · Media · Category · Price type · Collection · Review | **Submit for review.** Save draft; add description, condition, optional attributes and short video; preview public alias, price and pickup arrangements. |

**Edge case and recovery.** Free requires zero; urgent requires collect-by; invalid or unready media blocks submit. Material edits invalidate prior review.

**Notification.** Owner receives moderation decision; reviewer receives queued work.

### UX-11 · My listings

**Route** `/my-listings` · [Desktop image](../design/role-workflows/screens/ux-11-my-listings.png)

| Page fields or controls | Action and outcome |
| --- | --- |
| Filter · Status · Item · Last update | **Open listing.** Edit, withdraw, extend or record an external sale when permitted; review rejection reasons. |

**Edge case and recovery.** An active reservation or unresolved handover blocks conflicting withdrawals and external-sale closures.

**Notification.** Participants receive committed availability changes.

### UX-12 · Saved items

**Route** `/saved` · [Desktop image](../design/role-workflows/screens/ux-12-saved-items.png)

| Page fields or controls | Action and outcome |
| --- | --- |
| Collection · Availability | **Open saved item.** Save or remove a favorite; show unavailable status without exposing withdrawn private content. |

**Edge case and recovery.** Repeat save is idempotent; revoked community access removes the item from results.

**Notification.** None.

### UX-13 · Inbox

**Route** `/inbox` · [Desktop image](../design/role-workflows/screens/ux-13-inbox.png)

| Page fields or controls | Action and outcome |
| --- | --- |
| Filter · Pinned · Unread | **Open conversation.** Find a participant thread by alias or item; open pinned support. |

**Edge case and recovery.** Reconnect resumes from last durable message. Blocked or removed users cannot join via stale sockets.

**Notification.** Unread counts based on persisted messages.

### UX-14 · Conversation and offers

**Route** `/inbox/[id]` · [Desktop image](../design/role-workflows/screens/ux-14-conversation-and-offers.png)

| Page fields or controls | Action and outcome |
| --- | --- |
| Listing · Proposal · Expires · Actions | **Send offer.** Exchange messages, attachments and immutable offer cards. Counter creates a linked proposal (max 1 active pending offer/proposal per thread). Offer/reserve actions disabled on `FREE` listings. |

**Edge case and recovery.** Reject expired or superseded cards, duplicate sends, message edits/deletions while an active deal or report exists, and unauthorized room access. Block/report available (staff support threads cannot be blocked). Never show phone/call icons. Outside hours allow questions with quiet alerts.

**Notification.** Notify the other participant after commit.

### UX-15 · Appointments

**Route** `/activity?tab=appointments` · [Desktop image](../design/role-workflows/screens/ux-15-appointments.png)

| Page fields or controls | Action and outcome |
| --- | --- |
| Type · Start and end · Participants · Instructions · Status | **Request appointment.** Propose, confirm, mutually reschedule, cancel, complete or record no-show. Chat appointments are P1. |

**Edge case and recovery.** Overlapping accepted slots fail atomically. Inspection never reserves; if another buyer reserves the listing, open pending inspections for that listing are automatically cancelled and buyers notified. Retain old slot until rescheduling succeeds.

**Notification.** Counterparty and relevant reminder recipients.

### UX-16 · Reservations and transactions

**Route** `/activity?tab=transactions` · [Desktop image](../design/role-workflows/screens/ux-16-reservations-and-transactions.png)

| Page fields or controls | Action and outcome |
| --- | --- |
| Listing · Agreement · Hold · Cash and handover · Outcome | **Review my confirmation.** Propose and accept one hold, inspect expiry, confirm own handover and cash, or raise dispute. Free items require dual handover only. |

**Edge case and recovery.** One confirmation cannot complete a sale; mismatched amounts, no-show, external sale and no reply have distinct outcomes. A claim prevents automatic release.

**Notification.** Notify counterparty on transition; escalate unresolved cases.

### UX-17 · Community support

**Route** `/inbox/support` · [Desktop image](../design/role-workflows/screens/ux-17-community-support.png)

| Page fields or controls | Action and outcome |
| --- | --- |
| Topic · Linked item or deal · Message · Case status | **Send to support.** Open case within persistent support thread; attach authorized evidence, track, resolve or reopen. |

**Edge case and recovery.** Closing a case keeps the thread. Internal staff notes must never enter resident history or notifications.

**Notification.** Assigned staff and requester on public state changes.

### UX-18 · Notifications

**Route** `/notifications` · [Desktop image](../design/role-workflows/screens/ux-18-notifications.png)

| Page fields or controls | Action and outcome |
| --- | --- |
| Filter · Type · Target | **Open notification.** Read alerts and follow safe deep links; mark read. |

**Edge case and recovery.** Recheck scope after revocation, expiry or deletion; stale links show safe recovery.

**Notification.** Push only when opted in; private details omitted.

### UX-19 · Profile and availability

**Route** `/profile · /profile/privacy` · [Desktop image](../design/role-workflows/screens/ux-19-profile-and-availability.png)

| Page fields or controls | Action and outcome |
| --- | --- |
| Contact · Community · Chat hours · Quiet mode · Time zone | **Save preferences.** Edit profile, reveal own fields, set away reply and chat hours, change phone via OTP (`CHANGE_PHONE`), leave community or request account deletion/anonymisation, and sign out. No password UI. |

**Edge case and recovery.** Collection slots stay independent. Leaving a community or deleting an account requires closing/withdrawing open listings and checks against unresolved active deals; retain mandatory deal/audit history. Clear reveal and private state on navigation/logout. Validate overlapping or overnight schedules.

**Notification.** Confirm security-sensitive changes via approved channel.

### UX-20 · Offers and services

**Route** `/offers` · [Desktop image](../design/role-workflows/screens/ux-20-offers-and-services.png)

| Page fields or controls | Action and outcome |
| --- | --- |
| Provider · Offer · Validity · Verification · Handler | **Enquire.** Open published offer terms and contact the assigned enquiry handler via `provider_enquiries`; capture service interest. No star ratings or instant booking in P0; formal quote workflows are P1. |

**Edge case and recovery.** Expired proof, revoked reuse rights or disabled regulated content suppress affected offers. No guaranteed bookings or provider login.

**Notification.** Assigned enquiry handler after committed request.

### UX-21 · Community updates

**Route** `/community/updates` · [Desktop image](../design/role-workflows/screens/ux-21-community-updates.png)

| Page fields or controls | Action and outcome |
| --- | --- |
| Notice · Valid until · Priority · Read status | **Read notice.** Read scoped notices and acknowledge when requested; content publishing follows release gate M24. |

**Edge case and recovery.** Expired or wrong-community notices disappear; duplicate acknowledgement is harmless.

**Notification.** Only opted or authorized recipients per notice rules.

### UX-22 · Guidelines

**Route** `/community/guidelines` · [Desktop image](../design/role-workflows/screens/ux-22-guidelines.png)

| Page fields or controls | Action and outcome |
| --- | --- |
| Policy · Scope · Effective date · Acknowledgement | **Acknowledge version.** Read platform and local rules and record acceptance of the exact effective version. |

**Edge case and recovery.** A stale version never satisfies a newer requirement; preserve the prior acceptance.

**Notification.** Prompt affected members when a new acknowledgement is required.

## Community Admin

### UX-23 · Community dashboard

**Route** `/admin` · [Desktop image](../design/role-workflows/screens/ux-23-community-dashboard.png)

| Page fields or controls | Action and outcome |
| --- | --- |
| Community · Resident applications · Provider drafts · Escalations | **Review queue.** Inspect scoped health, queue age, active listings and masked confirmed GMV. |

**Edge case and recovery.** A failed metric is unavailable, never zero; URL changes cannot switch to an unassigned community.

**Notification.** Local review tasks and overdue work.

### UX-24 · Invitations

**Route** `/admin/invitations` · [Desktop image](../design/role-workflows/screens/ux-24-invitations.png)

| Page fields or controls | Action and outcome |
| --- | --- |
| Community · Expiry · Max uses · Phone binding · Redemptions | **Create invitation.** Generate QR/link, review redemptions or revoke. Store digest and display/share the secret deliberately. |

**Edge case and recovery.** Reject expired creation and excess uses. Revoke can block unused invitations without ejecting approved members.

**Notification.** Issuer sees result; distribution through chosen authorized channel.

### UX-25 · Resident verification

**Route** `/admin/residents` · [Desktop image](../design/role-workflows/screens/ux-25-resident-verification.png)

| Page fields or controls | Action and outcome |
| --- | --- |
| Applicant · Evidence · Membership · Decision reason | **Review application.** Approve, reject or suspend scoped membership; inspect unit-collision warnings when another active/pending/suspended record matches the same building and unit; reveal only authorized evidence with a recorded reason. |

**Edge case and recovery.** Concurrent decisions require reload. Suspension immediately terminates active socket subscriptions and removes future listing access; existing claims route to support. Requires staff MFA (TOTP/passkey).

**Notification.** Applicant gets safe outcome, never internal notes.

### UX-26 · Listings and moderation

**Route** `/admin/listings · /admin/moderation` · [Desktop image](../design/role-workflows/screens/ux-26-listings-and-moderation.png)

| Page fields or controls | Action and outcome |
| --- | --- |
| Source · Version · Rule results · Evidence · Decision | **Review revision.** Inspect queue and auto-approved history; approve, reject or request changes. Provider drafts always receive manual approval. |

**Edge case and recovery.** Stale revision, missing consent, failed media or blocked regulated type cannot publish; verifier cannot approve own broker submission.

**Notification.** Owner/verifier gets result; approved content enters feed after commit.

### UX-27 · Moderation settings

**Route** `/admin/moderation/settings` · [Desktop image](../design/role-workflows/screens/ux-27-moderation-settings.png)

| Page fields or controls | Action and outcome |
| --- | --- |
| Mode · Trust count · High value · Version | **Review change.** Change predefined local rules and inspect effective mandatory platform rules. |

**Edge case and recovery.** Unexpected rule failure routes to human review. A concurrent config change requires new preview.

**Notification.** Audit changes; alert responsible local staff.

### UX-28 · Provider verification

**Route** `/admin/providers` · [Desktop image](../design/role-workflows/screens/ux-28-provider-verification.png)

| Page fields or controls | Action and outcome |
| --- | --- |
| Business · Verification scope · Evidence · Licence expiry · Reviewer | **Record decision.** Formally verify, request evidence, suspend or expire provider verification. Show limits of resident-facing badge. |

**Edge case and recovery.** Group assignment or phone contact does not verify provider. Check listing permit separately from business credentials.

**Notification.** Verifier receives action; affected published offers need review.

### UX-29 · Broker intake and assignment

**Route** `/admin/inbound` · [Desktop image](../design/role-workflows/screens/ux-29-broker-intake-and-assignment.png)

| Page fields or controls | Action and outcome |
| --- | --- |
| Source · Community · Verifier · Permission · Queue | **Assign intake.** Manage source assignments and triage manually captured messages, duplicate reports and withdrawn consent. |

**Edge case and recovery.** Do not expose other groups or private contact info. Retry conversion returns the existing draft.

**Notification.** Notify newly assigned verifier or admin reviewer.

### UX-30 · Provider post editor

**Route** `/admin/listings/new` · [Desktop image](../design/role-workflows/screens/ux-30-provider-post-editor.png)

| Page fields or controls | Action and outcome |
| --- | --- |
| Type · Provider · Public copy · Price and validity · Evidence · Handler | **Preview post.** Prepare authorized post, compare source with public preview, save draft and submit for human review. |

**Edge case and recovery.** Original message or proof never auto-copies into public media. Missing expiry, handler, clearance or authorized assets blocks release.

**Notification.** Queue draft; notify author after review.

### UX-31 · Support desk

**Route** `/admin/support` · [Desktop image](../design/role-workflows/screens/ux-31-support-desk.png)

| Page fields or controls | Action and outcome |
| --- | --- |
| Case · Category · Priority · Public reply · Internal note | **Update case.** Claim, answer, request information, resolve, reopen or escalate with reason. Preserve actual staff actor. |

**Edge case and recovery.** Competing assignments detect conflict; internal note and public reply are separate operations.

**Notification.** Public replies notify resident; internal notes only assigned staff.

### UX-32 · Provider enquiries

**Route** `/admin/enquiries` · [Desktop image](../design/role-workflows/screens/ux-32-provider-enquiries.png)

| Page fields or controls | Action and outcome |
| --- | --- |
| Offer · Handler · Enquiry · Status | **Respond to enquiry.** Route enquiry, reassign within scope, respond and close with outcome. |

**Edge case and recovery.** Expired offer disables new enquiries; existing authorized case history remains available.

**Notification.** Resident and assigned handler receive relevant updates.

### UX-33 · Deal oversight

**Route** `/admin/deals` · [Desktop image](../design/role-workflows/screens/ux-33-deal-oversight.png)

| Page fields or controls | Action and outcome |
| --- | --- |
| Deal · Outcome · Agreed amount · Handover claims | **Review dispute.** Inspect authorized case context (including immutable chat evidence), document investigation, execute audited Dispute Force-Release (`DISPUTED -> CANCELLED`) to unlock stranded inventory, or escalate. |

**Edge case and recovery.** Admin cannot impersonate a participant or fabricate financial confirmation. Automated expiry leaves disputed holds intact until explicit audited resolution.

**Notification.** Parties receive safe case outcome; platform on escalation.

### UX-34 · Reports and analytics

**Route** `/admin/reports · /admin/analytics` · [Desktop image](../design/role-workflows/screens/ux-34-reports-and-analytics.png)

| Page fields or controls | Action and outcome |
| --- | --- |
| Period · Queue · Cash sales · Disputes · Financial totals | **Review report.** Triage reports, assign follow-up and compare operational measures and reported GMV. |

**Edge case and recovery.** Exclude disputed, unconfirmed and externally sold items from confirmed GMV; free handover counts separately.

**Notification.** Report decisions to authorized parties; ordinary filtering is silent.

### UX-35 · Categories and local settings

**Route** `/admin/categories · /admin/settings` · [Desktop image](../design/role-workflows/screens/ux-35-categories-and-local-settings.png)

| Page fields or controls | Action and outcome |
| --- | --- |
| Category · Fallback · Support hours · Expiry defaults · Feature limits | **Review settings.** Manage local catalogue and operating defaults under global constraints. |

**Edge case and recovery.** Retiring an in-use category preserves history. Reject attempts to enable a restricted platform feature.

**Notification.** Audit accepted changes; notify affected staff.

### UX-36 · Publish community updates

**Route** `/admin/updates` · [Desktop image](../design/role-workflows/screens/ux-36-publish-community-updates.png)

| Page fields or controls | Action and outcome |
| --- | --- |
| Title · Body · Start and expiry · Pin · Audience | **Publish notice.** Save, preview, publish, pin, expire and optionally notify; milestone M24, release priority P1. |

**Edge case and recovery.** Invalid date range fails; retries never duplicate notices or broadcast. Expiry removes from active feed.

**Notification.** Scoped recipients after successful publish.

### UX-37 · Manage guidelines

**Route** `/admin/guidelines` · [Desktop image](../design/role-workflows/screens/ux-37-manage-guidelines.png)

| Page fields or controls | Action and outcome |
| --- | --- |
| Title · Scope · Version · Effective date · Acceptance | **Publish version.** Preview local rules, publish and track acceptance without weakening platform policy. |

**Edge case and recovery.** Stale edits conflict; draft changes do not alter previously accepted text.

**Notification.** Notify affected members on effective version change.

### UX-38 · Community audit

**Route** `/admin/audit` · [Desktop image](../design/role-workflows/screens/ux-38-community-audit.png)

| Page fields or controls | Action and outcome |
| --- | --- |
| Actor · Event · Target · Reason · Date | **Inspect event.** Review scoped decision history and privileged access. |

**Edge case and recovery.** Cannot edit audit records or expand scope through a direct link; raw private evidence excluded.

**Notification.** Silent authorized read.

## Community Broker Verifier

### UX-39 · Assigned groups

**Route** `/verifier/groups` · [Desktop image](../design/role-workflows/screens/ux-39-assigned-groups.png)

| Page fields or controls | Action and outcome |
| --- | --- |
| Group alias · Community · Assignment · Contact method | **Open group.** View assigned sources and queue; record source context without scraping chats. |

**Edge case and recovery.** Unassignment immediately ends access; assigned admin must reassign open drafts or pending intake. Group membership itself grants no reuse rights.

**Notification.** Assignment changes notify verifier.

### UX-40 · Manual intake

**Route** `/verifier/intake` · [Desktop image](../design/role-workflows/screens/ux-40-manual-intake.png)

| Page fields or controls | Action and outcome |
| --- | --- |
| Group · Broker · Received at · Source reference · Material | **Save intake.** Record one authorized submission, attach restricted material and match or flag duplicate. |

**Edge case and recovery.** Same reference in same source opens existing intake. Without permission restrict processing to minimal contact and permission tracking.

**Notification.** Flag missing evidence to assignee; never notify a group automatically.

### UX-41 · Permission and evidence

**Route** `/verifier/intake/[id]/permission` · [Desktop image](../design/role-workflows/screens/ux-41-permission-and-evidence.png)

| Page fields or controls | Action and outcome |
| --- | --- |
| Call outcome · Permission scope · Target · Valid until · Evidence | **Record permission.** Log caller, time, broker identity, allowed material and withdrawal conditions; route provider evidence to admin. |

**Edge case and recovery.** No answer or refusal prevents conversion. Revocation or expiry blocks use and triggers removal of affected public material.

**Notification.** Assigned admin gets withdrawal or evidence exception.

### UX-42 · Prepare broker post

**Route** `/verifier/drafts/[id]` · [Desktop image](../design/role-workflows/screens/ux-42-prepare-broker-post.png)

| Page fields or controls | Action and outcome |
| --- | --- |
| Public title · Media · Terms · Handler · Revision | **Send for approval.** Preview resident-facing draft and submit exact revision to community admin. |

**Edge case and recovery.** Submitting twice creates one review task; scope change or added photo requires new permission. Verifier cannot publish.

**Notification.** Assigned community admin receives one review task.

### UX-43 · My submissions

**Route** `/verifier/submissions` · [Desktop image](../design/role-workflows/screens/ux-43-my-submissions.png)

| Page fields or controls | Action and outcome |
| --- | --- |
| Status · Reviewer note · Revision · Community | **Revise draft.** Track submitted, returned, rejected, approved and withdrawn posts; compare revision and resubmit. |

**Edge case and recovery.** Old approval does not authorize a newer draft. Closed or withdrawn permission needs a new grant before reuse.

**Notification.** Verifier receives admin decision; residents see only eligible published version.

## Delegated moderator

### UX-44 · Assigned review and reports

**Route** `/moderation/assigned` · [Desktop image](../design/role-workflows/screens/ux-44-assigned-review-and-reports.png)

| Page fields or controls | Action and outcome |
| --- | --- |
| Assignment · Scope · Finding · Evidence | **Send recommendation.** Review and report under explicit delegation. Final local decisions follow the assigned admin policy. |

**Edge case and recovery.** Broker-verifier grant alone does not unlock this queue. No unrestricted contact, chat or protected evidence access.

**Notification.** Assigned admin gets recommendation; no resident-facing decision from this action.

## Release and operating decisions

P0 includes provider enquiries, inspection and pickup appointments, reported cash and free handover. P1 retains moving-out bundles, live-chat appointments, announcements, enhanced attachments, service assistance requests/quotations and richer calendars. For P1 service assistance the resident submits service type, preferred date, community and authorized contact method; assigned staff route to a verified provider, capture quoted lines, currency and expiry, and record the resident’s decision. An expired quote cannot be accepted; provider charge and platform revenue stay separate from resident GMV. Formal provider accounts, automated extraction, commercial settlement and cross-community access policy remain later scope. Preserve regulated feature gates. Open owner decisions include retention, moderation thresholds, community health alert age, permission evidence sufficiency, publication on consent withdrawal during an active case and regulated clearance authority. Default to suppressing public access while restricted evidence is reviewed.

## Cross-role journeys for acceptance

| Journey | Given and action | Visible result and invariant |
| --- | --- | --- |
| Broker call through publication (M09, M11, M13, M23) | A verifier is assigned a group. A broker allows photos A and B and the offer text for Marina Heights for one week. The verifier prepares a post with photo C. | Submission identifies C as outside permission. Removing C permits submission. The admin reviews the exact resident preview, formally verifies the provider for the relevant activity and may publish. No broker phone number or permission evidence is public. |
| Returned broker draft | The admin returns revision 2 with a reason. The verifier prepares revision 3. Another admin still has revision 2 open. | Revision 2 cannot publish. The verifier sees why the post was returned; the new review points to revision 3. The author cannot approve their own verifier submission by switching screens. |
| Withdrawn offer | The broker withdraws reuse permission after publication while a resident has the detail page open. | Future reads and enquiries reject the affected offer, stale cards refresh and the assigned admin receives a review task. Keep private case history under retention policy and explain withdrawal to an existing enquirer without exposing source notes. |
| Applicant to first listing (M08–M14) | A guest follows an invite, verifies their phone, applies and is approved. They submit a free item with a photo. | Approval opens only the invited community. The free item needs handover terms but no cash amount. It becomes discoverable after the applicable moderation decision. |
| Negotiation through handover (M15–M21) | Two residents counter and accept AED 325, arrange inspection and later accept a reservation. Buyer reports cash and handover; seller has not confirmed. | Inspection and price agreement alone leave inventory available. Accepted reservation blocks a competing hold. One confirmation keeps payment pending. Matching dual confirmation closes the deal and contributes AED 325 once. |
| Report to platform (M22, M25) | A resident reports a no-show, the Community Admin investigates, then escalates. | Assigned platform reviewer sees authorized case context. Resident sees safe updates; private staff notes stay restricted. Resolution cannot manufacture a cash confirmation. |
| Privacy and membership change (M04, M09, M22) | A suspended resident opens yesterday’s notification, refreshes media or reconnects chat. | Recheck current rights on each channel, end unauthorized subscriptions, and retain only permitted support/status access. Generic membership support must not expose the regular resident inbox. |

## Maintaining the specification

Keep UX identifiers stable. For each change, review the affected route, actor, form fields, command, entity constraints, notification and failure case together. Use the established M01–M26 dependencies and owner gates. Attach automated evidence only after running the relevant module tests. A new UI field that changes authorization, price, consent, retention or transaction state requires a corresponding domain rule and acceptance case. Use the original Word files for historical diagrams and the linked supplements for these newer workflow and data decisions.
