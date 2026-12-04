# Use cases, workflows & page design

Experience specification for resident, community admin and platform admin

Good things, another chapter.  |  MVP baseline  |  Draft for implementation review

The [role and page acceptance catalogue](04_Role_Page_Acceptance.md) and [web image gallery](../design/role-workflows/gallery.html) extend the original inventory with verifier intake, scoped approval, notifications and recovery states. The [platform review](../design/super-admin/README.md) specifies the Super Admin pages.

## 1. Navigation and page flow

![Original diagram](diagrams/02_Workflows_and_Pages-rId11.png)

Desktop: left sidebar (Home, Marketplace, Sell, Inbox, My Listings, Saved, Appointments, Transactions; Community Updates, Offers & Services, Guidelines), top search and notification/profile controls. Mobile: Home, Saved, Sell, Inbox, Profile bottom bar; secondary activities accessible in Profile and Inbox. Appointments and Transactions may be tabs on the same activity page for MVP; desktop links route to those tabs.

## 2. Resident page inventory

| Page / route | Content, fields and actions |

| --- | --- |

| Landing / | Brand, tagline, value proposition; sign in or use invite link; no public listings. |

| Join /join/[token] | Community name read-only; validate token, expiry and redemption; continue to OTP. |

| Login /login; /verify | Country code, phone, phone-only SMS OTP, resend cooldown, error and expiry states. |

| Onboarding /onboarding | Name, resident type, building/unit, optional email and move-out date, terms; submit for approval (required before `/pending`). |

| Pending /pending | Verification state, resident-safe reason if rejected/suspended/expired, resubmit or contact support; no private feed or "Go to Home" bypass. |

| Home /marketplace/home | Community identity, quick sell, latest/urgent items, offers, updates, own activity and upcoming appointments. |

| Marketplace /marketplace | Dynamic categories, search, condition, price/free, urgency, availability, seller type, sort, saved toggle; empty/loading states. |

| Listing /listing/[id] | Gallery, video, price, condition, attributes, availability/deadline, verified resident alias, seller hours, questions, offer, appointment, reserve, report. |

| Sell /sell; edit /listing/[id]/edit | Three-step form: item/media, pricing/pickup, preview; save draft and submit; show moderation result. |

| My Listings /my-listings | Draft, pending, published, reserved, sold, expired, rejected; edit, withdraw, extend, external sale. |

| Saved /saved | Saved items and offers, remove, unavailable status. |

| Inbox /inbox | All, Buying, Selling, Support; unread, last message, search; pinned Community Support. |

| Conversation /inbox/[id] | Listing context, messages, media, structured offers, chat/pickup appointments, reservation, close-deal actions, report/block. |

| Appointments /activity?tab=appointments | Upcoming/past/cancelled; time, type, resident alias, status, reschedule/cancel, open chat. |

| Transactions /activity?tab=transactions | Active, completed, disputed, cancelled; agreed amount mask, confirmation, closure reason, linked chat. |

| Support /inbox/support | Persistent admin chat, issue shortcuts, optional listing/deal reference, attachments, case status, reopen. |

| Notifications /notifications | Read/unread, action deep links, reminder status. |

| Profile /profile; /profile/privacy | Own contact fields masked, preferences, chat hours, community info, change phone OTP flow, leave community / delete account, sign out. |

| Updates /community/updates | Admin-published notices, events, expiry; read and acknowledge if needed (P1). |

| Offers /offers | Admin-published provider offers, pricing/terms, expiry, verification badge, Enquire / Request Quote to assigned handler (no star ratings or instant booking in P0). |

| Guidelines /community/guidelines | Platform and community policies, version, acceptance, safety and collection rules. |

## 3. Admin and platform page inventory

| Role / page | Information and actions |

| --- | --- |

| Community Admin /admin | Action queue, verified members, active listings, confirmed deals, masked GMV, reports. |

| /admin/residents | Search aliases, membership state, approve/reject/suspend, restricted audited reveal, evidence. |

| /admin/invitations | Create QR/link, expiry, max uses, optional phone binding, revoke, redemption count. |

| /admin/listings; /admin/moderation | Filter by source/status; approve/reject/request changes; auto-approved review and decision history. |

| /admin/moderation/settings | Manual/automatic/hybrid mode; predefined conditions, trust count, price threshold, version. |

| /admin/providers; /admin/inbound | Provider profile, verification scope and documents; authorized WhatsApp source, attachments, convert to draft. |

| /admin/listings/new | Admin listing form: type, provider, pricing, offer dates, terms, permit evidence and enquiry handler. |

| /admin/support | Shared support list, resident chat, case category, priority, assignment, internal notes, resolve/escalate. |

| /admin/enquiries; /admin/deals | Assigned provider enquiries, transaction outcome, report, restricted context; no free browsing of private chats. |

| /admin/reports; /admin/analytics | No-show, disputes, confirmed GMV, conversion, moderation rates, support turnaround. |

| /admin/categories; /admin/settings | Category extensions, availability defaults, enabled features, support hours, retention configuration. |

| /admin/updates; /admin/guidelines | Draft/publish/pin/expire notices; version community policies and acceptance. |

| /admin/audit | Administrative decisions, protected data access and scope filters. |

| Super Admin /platform | Global metrics, communities, administrators, users, seeded roles, categories, policy, provider oversight, escalated cases, settings and audit; assign community scope. |

## 4. Listing form and card information

| Step | Fields / behaviour |

| --- | --- |

| 1 — Item | 1–8 photos; optional 30s video; title; description; dynamic category/Other; condition; conditional brand/dimensions/attributes. |

| 2 — Price and pickup | Fixed/negotiable/free; amount unless free; reason regular/moving/urgent; available-from, collect-by required for urgent; flexible/today/specific windows; pickup/delivery arrangement; optional dismantling/transport. |

| 3 — Preview | Cover photo, public alias, privacy notice, moderation expectation, edit/save draft/submit (enters review or auto-publishes per rules). |

| Admin extension | External provider; source; offer discount/starting price/quote; valid dates; terms; verification and permit evidence; handler; authorized target community. |

| Card | Cover 4:3, title max 2 lines, AED price/free/quote, condition, urgency, availability, seller type, verified scope, favorite, posted time, reserved state. Never expose phone/unit. |

| Details | Gallery, full description, dynamic attributes, seller preferred chat hours, collection windows, deadline, offer/question/reserve/appointment CTAs. |

## 5. Invitation and posting workflows

![Original diagram](diagrams/02_Workflows_and_Pages-rId12.png)

![Original diagram](diagrams/02_Workflows_and_Pages-rId13.png)

Exceptions: expired or revoked invitation is blocked; inactive membership cannot publish; invalid media returns to draft; unexpected rule evaluation goes to review; material edits trigger re-evaluation. Rejected posts retain review reason.

## 6. Conversation and appointment workflows

![Original diagram](diagrams/02_Workflows_and_Pages-rId14.png)

Desktop inbox: left pane list of resident aliases and product context; right pane conversation with listing header and structured action cards. Mobile: list then full-screen conversation with back navigation and sticky composer. Never display phone/call icons in chat headers. Outside seller hours messages remain allowed; automatic availability reply and quiet notifications. Live-chat appointments are P1. Show scheduled preferred chat hours separately from live online status (which defaults to off). Message editing/deletion is locked while an active deal or report references the conversation.

| Appointment type | Use case and fields |

| --- | --- |

| Live chat | Buyer wants to discuss television at 7 PM; start/end, requester/recipient, confirmation; P1 scheduling. |

| Inspection | Buyer checks washing machine before commitment; time, meeting instructions, status; no automatic reserve. |

| Pickup | Agreed sofa collection; proposed time, seller acceptance, private meeting instructions, reminder, completion/no-show. |

| Delivery / service | Future transport/packing booking; provider, quote, schedule, completion. |

## 7. Reservation and transaction outcomes

![Original diagram](diagrams/02_Workflows_and_Pages-rId15.png)

| Exception | Expected action |

| --- | --- |

| Competing buyer | Reject second active reservation; allow enquiries or interest. |

| Buyer no-show | Report, notify seller/admin; release only after appointment time has passed and no unresolved handover claim exists. |

| Seller ghosts | Reminder and support case; close unconfirmed or admin-release if unresolved. |

| Contested dispute deadlock | Hold stays protected against automatic expiry; authorized Community Admin may execute audited Dispute Force-Release (`DISPUTED -> CANCELLED`) to unlock listing without fabricating payment/GMV. |

| One party confirms | Keep confirmation pending; remind other; block unilateral cancel or external-sale closure; escalate if disputed. |

| Both confirm matching amount and handover | Complete, mark sold, record reported GMV. |

| Neither confirms | Unconfirmed outcome, not successful sale. |

| External sale | Seller marks externally sold, excluded from confirmed GMV. |

| Free giveaway | Both confirm handover; no payment required. |

## 8. Community support and content

![Original diagram](diagrams/02_Workflows_and_Pages-rId16.png)

Support topics include listing approval, buyer ghosting, cash dispute, suspicious provider, membership, technical issue, category request, moving quote and community rules. Staff respond as Community Support; retain actual staff identity internally. Notes are admin-only. Support cases may be resolved independently of persistent conversation.

| Content | Owner / example / fields |

| --- | --- |

| Community updates | Community Admin authorized by management; garage sale or lift notice; title, type, content, media, publish/expiry, event start/end, pin, notify. |

| Offers & Services | Provider supplies authorized WhatsApp content; admin verifies, drafts/publishes and updates; title, provider, type, price/discount, validity, terms, handler, evidence. |

| Guidelines | Super Admin global safety/terms; Community Admin local collection rules; title, category, scope, version, effective date, acceptance requirement. |

| Personal masking | Eye icon on own phone/email/unit and financial summaries; reset on navigation/logout; admin reveal requires authorization and reason. |

## 9. Responsive design and acceptance

| Component | Desktop / mobile |

| --- | --- |

| Feed | 3–4 columns with sidebar filters / 2 columns with filter sheet; card focus and favorites. |

| Product detail | Gallery left, sticky information/action right / stacked gallery with sticky CTA. |

| Create listing | Centered form + preview / three-step full screen; camera/gallery and upload progress. |

| Inbox | Split list and thread / list then thread; action cards and sticky composer. |

| Admin | Sidebar and tables / stacked cards or horizontally scrollable tables. |

| States | Loading skeleton, empty, offline, expired invitation, upload failure, rejected post, reserved/sold, no messages, permission denied; visible recovery action. |

Use semantic HTML, accessible color contrast and keyboard interaction. Do not imply payment escrow, precise location, or verified property status unless actually supported. Sample timings and labels are proposed defaults.