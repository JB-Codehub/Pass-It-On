# Functional & technical specification

Feature catalogue, architecture and PostgreSQL data dictionary

Good things, another chapter.  |  MVP baseline  |  Draft for implementation review

## 1. Feature catalogue and acceptance criteria

| Feature / priority | Use case and acceptance |

| --- | --- |

| Invitation + OTP / P0 | Admin shares QR/link; token determines community; expired/revoked link rejected; OTP rate limited; approved membership required. |

| Resident management / P0 | Admin verifies, suspends, renews; unauthorized residents cannot see community data. |

| Dynamic categories / P0 | Admin manages hierarchy and JSON schema; Other supported; backend validates attributes. |

| Listing / P0 | Resident posts new/used/free/urgent item with photos; draft, submission, review and publish; material edit re-evaluated. |

| Media / P0 | Direct private upload; ready assets only; thumbnails, video, cleanup and authorization. |

| Moderation rules / P0 | Manual, auto or hybrid; hardcoded evaluator + persisted config; mandatory policy first; fail closed to review; decision history. |

| Search and saved / P0 | Search only authorized community; filters, cursor paging, favorites. |

| Inbox / P0 | One listing thread per buyer; realtime text, quick questions, unread, read position, archive per user; support pinned. |

| Availability / P0 | Recurring chat hours, timezone, quiet hours and away reply; separate listing pickup windows. |

| Offers / P0 | Immutable offer/counteroffer history, intended recipient accepts, expiry checked. |

| Appointments / P0 | Inspection/pickup request and confirmation; separate from reservations; live chat booking P1. |

| Reservations / P0 | Single active reservation, transaction lock, expiry, no-show and exception handling. |

| Cash confirmation / P0 | Independent participant confirmation, matching amount, free handover exception, no automatic success on ghosting. |

| Privacy / P0 | Eye toggles for own phone/email/unit and financial summaries; no other resident contacts in API; admin reveal reason and audit. |

| Support / P0 | Persistent resident-admin conversation; shared queue, case assignment, notes, resolution, escalation. |

| Provider intake / P0 | Authorized WhatsApp copy/media, external profile, verify manually, admin posts permitted listings. |

| Community content / P0/P1 | Guidelines P0; updates P1; admin offers P0; version acceptance and expiry. |

| Reports + analytics / P0 | Abuse, dispute, no-show; confirmed GMV distinct from actual revenue and external sales. |

| PWA / P0 | Responsive installable shell, camera/gallery, secure cache, optional web push. |

| Services / P1 | Capture interest; quote transport/packing later; product and service payment separate. |

## 2. Architecture and media

Next.js App Router + TypeScript, Tailwind, React Hook Form/Zod, TanStack Query; Redux Toolkit only for complex shared state. NestJS modular monolith, REST and Socket.IO, Neon PostgreSQL with node-postgres, private local media initially with a future AWS S3 adapter, a separate worker with PostgreSQL-backed jobs, in-app/web push. No Redis until horizontal socket scaling; no Elasticsearch initially. PostgreSQL is source of truth; persist before broadcasting and fetch missed messages on reconnect.

Media: use the private local adapter initially. For the future S3 adapter, use a private marketplace bucket and separate sensitive-document bucket. Key pattern communities/{community_id}/listings/{listing_id}/images/{media_id}.webp; thumbnails and video siblings. Authorize upload, issue short-lived signed request, validate bytes and type, scan, strip EXIF, process thumbnail, mark READY, attach to listing. S3 holds bytes; PostgreSQL holds object keys and metadata. Signed read URLs only after scope checks. Chat attachments are private to participants. No sensitive data in generic PWA cache.

| Media | Suggested limits |

| --- | --- |

| Listing images | 1–8; 10 MB input each; target 200–500 KB optimized; 30–80 KB thumbnails. |

| Video | One per listing, 30 seconds, 25 MB max; MP4 H.264/AAC preferred. |

| Documents | 5 MB each, restricted PDF/JPEG, retention policy. |

| Cleanup | Abandoned uploads after 24h; approved deletion policy for archived content; preserve dispute evidence. |

## 3. Database conventions

PostgreSQL. UUID PK/FK (examples use human-readable codes for readability only); public IDs unique; money NUMERIC(12,2), currency CHAR(3), UTC TIMESTAMPTZ, local time via Asia/Dubai; timestamps default now(); nullable fields explicitly marked ?. Common fields id UUID PK, created_at TIMESTAMPTZ and updated_at TIMESTAMPTZ for mutable entities unless noted. Mapping and append-only tables need no updated_at. Examples are fictional, not executable SQL. Community consistency enforced by composite FKs or transactional validation; all scoped queries authorize membership.

## 01. users

Global identity

| Column | Type | Meaning / example |

| --- | --- | --- |

| public_id | varchar(26) | USR-1001 (public reference) |

| full_name | varchar(120) | Sample Resident |

| phone_e164 | varchar(20) | +97150XXXXXXX (unique) |

| email | varchar(255)? | resident@example.com |

| avatar_media_id | UUID? | profile asset FK |

| phone_verified_at | timestamptz? | OTP success |

| email_verified_at | timestamptz? | email proof |

| status | varchar(20) | ACTIVE |

| last_login_at | timestamptz? | last sign-in |

## 02. communities

Community tenant boundary

| Column | Type | Meaning / example |

| --- | --- | --- |

| public_id | varchar(26) | CM-001 |

| name | varchar(150) | Marina Heights |

| slug | varchar(100) | marina-heights (unique) |

| community_type | varchar(30) | RESIDENTIAL_BUILDING |

| description | text? | Private community |

| country_code | char(2) | AE |

| city | varchar(100) | Dubai |

| address | text? | Dubai Marina |

| currency | char(3) | AED |

| timezone | varchar(50) | Asia/Dubai |

| logo_media_id | UUID? | asset FK |

| cover_media_id | UUID? | asset FK |

| status | varchar(20) | ACTIVE |

| settings | jsonb | enabled types, expiry defaults, support hours |

| created_by | UUID | platform admin FK |

## 03. community_memberships

Resident/staff association

| Column | Type | Meaning / example |

| --- | --- | --- |

| community_id | UUID | CM-001 |

| user_id | UUID | USR-1001 |

| resident_type | varchar(30)? | TENANT |

| building_name | varchar(100)? | Tower A |

| unit_number | varchar(30)? | 1204 private |

| status | varchar(30) | APPROVED |

| invitation_id | UUID? | INV-001 |

| verification_method | varchar(30)? | MANUAL |

| verified_by | UUID? | admin |

| verified_at | timestamptz? | approval time |

| membership_expires_at | timestamptz? | lease expiry |

| joined_at | timestamptz | join time |

## 04. community_invitations

Invitation security

| Column | Type | Meaning / example |

| --- | --- | --- |

| token_hash | text | hash of random URL token |

| community_id | UUID | CM-001 |

| invitation_type | varchar(20) | REUSABLE |

| invited_phone | varchar(20)? | optional bound phone |

| max_uses | int? | 100 |

| use_count | int | 25 |

| expires_at | timestamptz | 2026-12-01 |

| revoked_at | timestamptz? | revocation |

| created_by | UUID | admin |

## 05. roles

Seeded role catalogue

| Column | Type | Meaning / example |

| --- | --- | --- |

| code | varchar(60) | COMMUNITY_ADMIN unique |

| name | varchar(100) | Community administrator |

| scope | varchar(20) | COMMUNITY |

| is_system | boolean | true |

## 06. permissions

Permission catalogue

| Column | Type | Meaning / example |

| --- | --- | --- |

| code | varchar(100) | listing:review unique |

| description | text | Review scoped listings |

## 07. role_permissions

Role to permission (composite PK, no id)

| Column | Type | Meaning / example |

| --- | --- | --- |

| role_id | UUID | role FK |

| permission_id | UUID | permission FK |

## 08. user_role_assignments

Scoped grant

| Column | Type | Meaning / example |

| --- | --- | --- |

| user_id | UUID | user |

| role_id | UUID | role |

| community_id | UUID? | null only for platform role |

| assigned_by | UUID | admin |

| assigned_at | timestamptz | grant time |

| revoked_at | timestamptz? | revocation |

## 09. otp_challenges

Protected OTP challenge

| Column | Type | Meaning / example |

| --- | --- | --- |

| phone_e164 | varchar(20) | +97150XXXXXXX |

| otp_digest | text | keyed digest or provider challenge |

| purpose | varchar(30) | LOGIN or CHANGE_PHONE |

| attempt_count | int | 1 |

| max_attempts | int | 5 |

| expires_at | timestamptz | 5 min |

| consumed_at | timestamptz? | single-use marker |

## 10. user_sessions

Refresh session

| Column | Type | Meaning / example |

| --- | --- | --- |

| user_id | UUID | user FK |

| refresh_token_hash | text | hashed token |

| device_info | jsonb | browser metadata |

| expires_at | timestamptz | session expiry |

| revoked_at | timestamptz? | logout |

## 11. user_preferences

Privacy preferences (user_id PK instead of id)

| Column | Type | Meaning / example |

| --- | --- | --- |

| user_id | UUID | user FK |

| mask_financial_amounts | boolean | true |

| mask_personal_information | boolean | true |

| show_online_status | boolean | false |

| show_read_receipts | boolean | true |

| show_chat_availability | boolean | true |

| notification_preview_enabled | boolean | false |

| preferences | jsonb | other preferences |

## 12. categories

Dynamic hierarchy and attributes

| Column | Type | Meaning / example |

| --- | --- | --- |

| community_id | UUID? | null global |

| parent_id | UUID? | parent category |

| name | varchar(100) | Sofas |

| slug | varchar(120) | sofas |

| listing_type | varchar(30) | PRODUCT |

| icon | varchar(80)? | armchair |

| description | text? | Furniture |

| attribute_schema | jsonb | [{key: brand, type: text}] |

| sort_order | int | 10 |

| is_active | boolean | true |

| created_by | UUID | admin |

## 13. listings

Unified marketplace listing

| Column | Type | Meaning / example |

| --- | --- | --- |

| public_id | varchar(26) | LST-1001 |

| community_id | UUID | CM-001 |

| category_id | UUID | CAT-001 |

| created_by | UUID | author |

| seller_user_id | UUID? | resident seller |

| provider_id | UUID? | external provider |

| listing_type | varchar(30) | PRODUCT |

| source | varchar(30) | RESIDENT |

| title | varchar(100) | IKEA sofa |

| description | text | Moving out |

| condition | varchar(30)? | GOOD |

| price_type | varchar(30) | NEGOTIABLE |

| price_amount | numeric(12,2)? | 350.00 |

| currency | char(3) | AED |

| quantity | int | 1 in MVP |

| quantity_remaining | int | 1 |

| sale_reason | varchar(30) | MOVING_OUT |

| availability_type | varchar(30) | SPECIFIC_SLOTS |

| available_from | timestamptz | 25 Nov 18:00 GST |

| collect_by | timestamptz? | 26 Nov 20:00 GST |

| fulfillment_type | varchar(30) | PICKUP |

| attributes | jsonb | brand, width_cm, transport, dismantling |

| status | varchar(30) | PUBLISHED |

| moderation_status | varchar(30) | APPROVED |

| verification_status | varchar(30) | NOT_APPLICABLE |

| enquiry_handler_user_id | UUID? | assigned admin |

| published_at | timestamptz? | publish time |

| expires_at | timestamptz? | expiry |

| closed_at | timestamptz? | closure |

| closure_reason | varchar(30)? | SOLD |

| version | int | 1 |

| approval_method | varchar(20)? | AUTOMATIC |

| approved_by | UUID? | null for system |

| approved_at | timestamptz? | approval time |

| approval_rule_version | varchar(30)? | 1.0.0 |

| approval_config_version | int? | 1 |

| deleted_at | timestamptz? | soft delete |

## 14. media_assets

Object metadata

| Column | Type | Meaning / example |

| --- | --- | --- |

| community_id | UUID? | scope |

| uploaded_by | UUID | uploader |

| purpose | varchar(30) | LISTING_IMAGE |

| storage_bucket | varchar(150) | passiton-marketplace-media |

| object_key | text | communities/cm/listings/lst/images/med.webp |

| thumbnail_key | text? | thumbnail object key |

| original_filename | varchar(255) | sofa.jpg |

| content_type | varchar(100) | image/webp |

| size_bytes | bigint | 285000 |

| width_px | int? | 1200 |

| height_px | int? | 900 |

| duration_seconds | numeric? | 20 |

| checksum | varchar(128)? | digest |

| access_level | varchar(30) | COMMUNITY |

| status | varchar(30) | READY |

| deleted_at | timestamptz? | cleanup marker |

## 15. listing_media

Listing to asset

| Column | Type | Meaning / example |

| --- | --- | --- |

| listing_id | UUID | listing FK |

| media_id | UUID | asset FK |

| display_order | int | 1 |

| is_cover | boolean | true |

| alt_text | varchar(255)? | Sofa front view |

## 16. listing_availability

Physical collection windows

| Column | Type | Meaning / example |

| --- | --- | --- |

| listing_id | UUID | listing |

| starts_at | timestamptz | 25 Nov 18:00 GST |

| ends_at | timestamptz | 25 Nov 21:00 GST |

| status | varchar(20) | AVAILABLE |

## 17. listing_favourites

Saved items (composite PK, no id)

| Column | Type | Meaning / example |

| --- | --- | --- |

| user_id | UUID | user |

| listing_id | UUID | listing |

## 18. listing_status_history

Append-only lifecycle

| Column | Type | Meaning / example |

| --- | --- | --- |

| listing_id | UUID | listing |

| previous_status | varchar(30) | PUBLISHED |

| new_status | varchar(30) | RESERVED |

| reason | varchar(100) | DEAL_ACCEPTED |

| actor_user_id | UUID? | system if null |

## 19. community_moderation_settings

Configurable code rules

| Column | Type | Meaning / example |

| --- | --- | --- |

| community_id | UUID | unique community |

| approval_mode | varchar(30) | HYBRID |

| require_previous_approvals | boolean | true |

| min_approved_listings | int | 2 |

| review_suggested_categories | boolean | true |

| review_reported_users | boolean | true |

| review_high_value_listings | boolean | true |

| high_value_threshold | numeric(12,2) | 2000 |

| review_material_changes | boolean | true |

| config_version | int | 1 |

| updated_by | UUID | admin |

## 20. moderation_decisions

Unified manual and automatic review history (replaces listing_reviews)

| Column | Type | Meaning / example |

| --- | --- | --- |

| community_id | UUID | community |

| listing_id | UUID | listing |

| listing_version | int | 1 |

| decision | varchar(30) | AUTO_APPROVED |

| decision_source | varchar(20) | SYSTEM |

| reason_codes | jsonb | [VALID_MEDIA, TRUSTED_RESIDENT] |

| evaluated_rules | jsonb | individual outcomes |

| comments | text? | review notes |

| rule_version | varchar(30) | 1.0.0 |

| config_version | int | 1 |

| performed_by | UUID? | admin if manual |

## 21. conversations

Unified resident/provider/support threads (replaces enquiries)

| Column | Type | Meaning / example |

| --- | --- | --- |

| community_id | UUID | CM-001 |

| listing_id | UUID? | null for support |

| buyer_user_id | UUID? | buyer for sale |

| seller_user_id | UUID? | seller for resident sale |

| assigned_admin_id | UUID? | support/provider handler |

| conversation_type | varchar(30) | RESIDENT_SALE or COMMUNITY_SUPPORT |

| status | varchar(20) | ACTIVE |

| initiated_by | UUID | requester |

| last_message_at | timestamptz? | latest activity |

| last_message_id | UUID? | message FK |

| closure_reason | varchar(30)? | DEAL_COMPLETED |

| closed_at | timestamptz? | closed time |

## 22. conversation_participants

Per-user inbox preferences

| Column | Type | Meaning / example |

| --- | --- | --- |

| conversation_id | UUID | CONV-001 |

| user_id | UUID | user |

| participant_role | varchar(20) | BUYER |

| last_read_message_id | UUID? | last read message |

| last_read_at | timestamptz? | read time |

| is_muted | boolean | false |

| is_archived | boolean | false |

| joined_at | timestamptz | join time |

## 23. conversation_messages

Persisted text and structured events

| Column | Type | Meaning / example |

| --- | --- | --- |

| conversation_id | UUID | thread |

| sender_user_id | UUID? | null system |

| message_type | varchar(30) | OFFER |

| content | text? | Can you accept AED 300? |

| reference_type | varchar(30)? | OFFER |

| reference_id | UUID? | offer FK validated by service |

| metadata | jsonb | display snapshot |

| client_message_id | UUID? | retry dedup key |

| edited_at | timestamptz? | edit |

| deleted_at | timestamptz? | redaction |

## 24. message_attachments

Private chat asset links

| Column | Type | Meaning / example |

| --- | --- | --- |

| message_id | UUID | message |

| media_id | UUID | asset |

| attachment_type | varchar(20) | IMAGE |

## 25. user_availability_settings

Seller chat preferences

| Column | Type | Meaning / example |

| --- | --- | --- |

| user_id | UUID | unique user |

| availability_mode | varchar(30) | SCHEDULED |

| timezone | varchar(50) | Asia/Dubai |

| allow_offline_messages | boolean | true |

| mute_outside_hours | boolean | true |

| auto_reply_enabled | boolean | true |

| auto_reply_message | text? | Available after 6 PM |

| unavailable_until | timestamptz? | away end |

## 26. user_availability_slots

Recurring chat hours

| Column | Type | Meaning / example |

| --- | --- | --- |

| user_id | UUID | user |

| day_of_week | smallint | 1 Monday |

| start_time | time | 18:00 |

| end_time | time | 21:00 |

| is_active | boolean | true |

## 27. offers

Immutable negotiation records

| Column | Type | Meaning / example |

| --- | --- | --- |

| conversation_id | UUID | thread |

| listing_id | UUID | listing |

| proposed_by | UUID | buyer |

| proposed_to | UUID | seller |

| parent_offer_id | UUID? | previous offer |

| amount | numeric(12,2) | 300 |

| currency | char(3) | AED |

| status | varchar(30) | PENDING |

| expires_at | timestamptz | offer expiry |

| responded_at | timestamptz? | response |

## 28. appointments

Chat/inspection/pickup schedule

| Column | Type | Meaning / example |

| --- | --- | --- |

| conversation_id | UUID | thread |

| deal_id | UUID? | linked reservation |

| appointment_type | varchar(30) | PICKUP |

| requested_by | UUID | buyer |

| requested_to | UUID | seller |

| starts_at | timestamptz | 26 Nov 10:00 GST |

| ends_at | timestamptz | 26 Nov 10:30 GST |

| meeting_instructions | text? | private lobby |

| status | varchar(30) | PROPOSED |

| confirmed_at | timestamptz? | acceptance |

| cancelled_at | timestamptz? | cancellation |

| cancellation_reason | text? | reason |

## 29. deals

Agreed transaction and reservation

| Column | Type | Meaning / example |

| --- | --- | --- |

| public_id | varchar(26) | DL-1001 |

| community_id | UUID | community |

| listing_id | UUID | listing |

| conversation_id | UUID | thread |

| accepted_offer_id | UUID? | offer |

| buyer_user_id | UUID | buyer |

| seller_user_id | UUID? | seller |

| provider_id | UUID? | future provider |

| proposed_by | UUID | initiator |

| quantity | int | 1 |

| listed_price | numeric(12,2) | 350 |

| agreed_amount | numeric(12,2) | 325 |

| currency | char(3) | AED |

| status | varchar(30) | RESERVED |

| proposal_expires_at | timestamptz | acceptance deadline |

| accepted_at | timestamptz? | acceptance |

| reserved_at | timestamptz? | reservation time |

| reservation_expires_at | timestamptz? | hold deadline |

| scheduled_pickup_at | timestamptz? | collection snapshot |

| collection_instructions | text? | private |

| completion_requested_by | UUID? | participant |

| completion_requested_at | timestamptz? | request time |

| confirmation_deadline_at | timestamptz? | review cutoff |

| completed_at | timestamptz? | mutual confirmation |

| closed_at | timestamptz? | closure |

| closure_reason | varchar(30)? | SUCCESS |

## 30. deal_confirmations

Independent participant confirmation

| Column | Type | Meaning / example |

| --- | --- | --- |

| deal_id | UUID | deal |

| confirmed_by | UUID | authenticated party |

| participant_type | varchar(20) | BUYER |

| handover_confirmed | boolean | true |

| payment_confirmed | boolean? | null for free |

| reported_amount | numeric(12,2) | 325 |

| confirmed_at | timestamptz | confirmation |

| comments | text? | Received |

## 31. deal_payments

Reported cash, not custody

| Column | Type | Meaning / example |

| --- | --- | --- |

| deal_id | UUID | deal |

| payer_user_id | UUID | buyer |

| payee_user_id | UUID? | seller |

| payee_provider_id | UUID? | future provider |

| payment_method | varchar(30) | CASH |

| amount | numeric(12,2) | 325 |

| currency | char(3) | AED |

| status | varchar(30) | MUTUALLY_CONFIRMED |

| external_reference | varchar(150)? | future gateway |

| platform_held_funds | boolean | false |

| confirmed_at | timestamptz? | confirmation |

## 32. deal_status_history

Append-only deal changes

| Column | Type | Meaning / example |

| --- | --- | --- |

| deal_id | UUID | deal |

| previous_status | varchar(30) | RESERVED |

| new_status | varchar(30) | CONFIRMATION_PENDING |

| reason | varchar(100) | BUYER_CONFIRMED |

| actor_user_id | UUID? | actor |

## 33. external_providers

No-login business profiles

| Column | Type | Meaning / example |

| --- | --- | --- |

| community_id | UUID | scope |

| provider_type | varchar(30) | SERVICE_PROVIDER |

| business_name | varchar(150) | Sample Movers |

| contact_person | varchar(120)? | private |

| phone_e164 | varchar(20)? | private |

| email | varchar(255)? | private |

| license_reference | varchar(100)? | license |

| license_expires_at | date? | expiry |

| verification_status | varchar(30) | VERIFIED |

| verified_by | UUID? | admin |

| verified_at | timestamptz? | time |

| verification_notes | text? | scope |

| status | varchar(20) | ACTIVE |

## 34. verification_documents

Restricted evidence

| Column | Type | Meaning / example |

| --- | --- | --- |

| membership_id | UUID? | resident owner |

| provider_id | UUID? | provider owner |

| listing_id | UUID? | listing permit owner |

| media_id | UUID | private asset |

| document_type | varchar(50) | TRADE_LICENSE |

| document_reference | varchar(150)? | reference |

| status | varchar(30) | APPROVED |

| expires_at | date? | expiry |

| reviewed_by | UUID? | admin |

| reviewed_at | timestamptz? | review time |

## 35. inbound_submissions

Manual authorized WhatsApp intake

| Column | Type | Meaning / example |

| --- | --- | --- |

| community_id | UUID | scope |

| provider_id | UUID? | provider |

| received_by | UUID | authorized verifier or admin performing scoped intake |

| source | varchar(30) | WHATSAPP_MANUAL |

| original_message | text | Offer description |

| external_reference | varchar(150)? | source reference |

| received_at | timestamptz | receipt |

| status | varchar(30) | CONVERTED |

| listing_id | UUID? | draft link |

## 36. inbound_submission_media

Intake attachments

| Column | Type | Meaning / example |

| --- | --- | --- |

| submission_id | UUID | inbound FK |

| media_id | UUID | asset FK |

## 37. reports

Safety and transaction reports

| Column | Type | Meaning / example |

| --- | --- | --- |

| community_id | UUID | scope |

| reported_by | UUID | resident |

| listing_id | UUID? | listing |

| deal_id | UUID? | deal |

| reported_user_id | UUID? | subject |

| report_type | varchar(40) | BUYER_NO_SHOW |

| description | text | Buyer did not arrive |

| status | varchar(30) | OPEN |

| assigned_to | UUID? | admin |

| resolution | text? | outcome |

| resolved_by | UUID? | admin |

| resolved_at | timestamptz? | time |

## 38. report_media

Report evidence

| Column | Type | Meaning / example |

| --- | --- | --- |

| report_id | UUID | report FK |

| media_id | UUID | asset FK |

## 39. user_blocks

Personal blocking

| Column | Type | Meaning / example |

| --- | --- | --- |

| blocked_by | UUID | requester |

| blocked_user_id | UUID | subject |

| community_id | UUID | scope |

| reason | varchar(50)? | SPAM |

## 40. support_cases

Issue tracking inside persistent admin chat

| Column | Type | Meaning / example |

| --- | --- | --- |

| public_id | varchar(26) | SUP-1001 |

| community_id | UUID | scope |

| conversation_id | UUID | thread |

| requester_user_id | UUID | resident |

| assigned_admin_id | UUID? | admin |

| category | varchar(50) | TRANSACTION_ISSUE |

| subject | varchar(150) | Buyer no-show |

| description | text | Summary |

| listing_id | UUID? | listing |

| deal_id | UUID? | deal |

| priority | varchar(20) | HIGH |

| status | varchar(30) | IN_PROGRESS |

| resolution | text? | result |

| escalated_to | UUID? | platform admin |

| first_response_at | timestamptz? | first reply |

| resolved_at | timestamptz? | resolution |

| closed_at | timestamptz? | closure |

## 41. support_case_notes

Internal notes only

| Column | Type | Meaning / example |

| --- | --- | --- |

| support_case_id | UUID | case |

| created_by | UUID | admin |

| content | text | Investigate prior reports |

## 42. support_case_history

Support event audit

| Column | Type | Meaning / example |

| --- | --- | --- |

| support_case_id | UUID | case |

| action | varchar(50) | CASE_RESOLVED |

| previous_status | varchar(30) | IN_PROGRESS |

| new_status | varchar(30) | RESOLVED |

| performed_by | UUID | admin |

| metadata | jsonb | resolution details |

## 43. notifications

User notification feed

| Column | Type | Meaning / example |

| --- | --- | --- |

| community_id | UUID? | scope |

| user_id | UUID | recipient |

| notification_type | varchar(50) | NEW_MESSAGE |

| title | varchar(150) | New enquiry |

| message | text | Generic privacy-safe message |

| action_url | text | relative deep link |

| payload | jsonb | reference IDs |

| read_at | timestamptz? | read marker |

## 44. announcements

Community updates (P1)

| Column | Type | Meaning / example |

| --- | --- | --- |

| community_id | UUID? | null platform-wide |

| title | varchar(150) | Garage sale |

| content | text | Weekend event |

| announcement_type | varchar(30) | EVENT |

| priority | varchar(20) | NORMAL |

| cover_media_id | UUID? | asset |

| event_starts_at | timestamptz? | start |

| event_ends_at | timestamptz? | end |

| is_pinned | boolean | true |

| status | varchar(20) | PUBLISHED |

| published_at | timestamptz? | publish |

| expires_at | timestamptz? | expiry |

| created_by | UUID | admin |

## 45. announcement_reads

Per-user notice read (composite PK)

| Column | Type | Meaning / example |

| --- | --- | --- |

| announcement_id | UUID | notice |

| user_id | UUID | reader |

| read_at | timestamptz | time |

## 46. guidelines

Policy scope

| Column | Type | Meaning / example |

| --- | --- | --- |

| community_id | UUID? | null platform-wide |

| title | varchar(150) | Collection policy |

| category | varchar(50) | SAFETY |

| acceptance_required | boolean | true |

| status | varchar(20) | ACTIVE |

| created_by | UUID | admin |

## 47. guideline_versions

Immutable policy text

| Column | Type | Meaning / example |

| --- | --- | --- |

| guideline_id | UUID | policy |

| version | int | 2 |

| content | text | Updated policy |

| effective_at | timestamptz | effective date |

| published_by | UUID | admin |

| published_at | timestamptz | publication |

## 48. guideline_acceptances

Version-specific acknowledgement

| Column | Type | Meaning / example |

| --- | --- | --- |

| guideline_version_id | UUID | version |

| membership_id | UUID | member |

| accepted_at | timestamptz | acceptance |

## 49. audit_logs

Administrative and security events

| Column | Type | Meaning / example |

| --- | --- | --- |

| community_id | UUID? | scope |

| actor_user_id | UUID? | actor |

| action | varchar(100) | MEMBERSHIP_APPROVED |

| entity_type | varchar(50) | MEMBERSHIP |

| entity_id | UUID | target |

| old_values | jsonb? | redacted |

| new_values | jsonb? | redacted |

| request_id | varchar(100) | correlation |

## 50. sensitive_access_logs

Privileged reveal audit

| Column | Type | Meaning / example |

| --- | --- | --- |

| actor_user_id | UUID | admin |

| target_user_id | UUID? | resident |

| community_id | UUID? | scope |

| field_name | varchar(100) | phone_e164 |

| access_reason | text | Support investigation |

| support_case_id | UUID? | case |

| accessed_at | timestamptz | time |

## 51. background_jobs

Reliable scheduled work / transactional outbox

| Column | Type | Meaning / example |

| --- | --- | --- |

| job_type | varchar(60) | RESERVATION_EXPIRE |

| payload | jsonb | deal ID |

| dedup_key | text | unique idempotency key |

| run_at | timestamptz | scheduled time |

| status | varchar(20) | PENDING |

| attempts | int | 0 |

| locked_until | timestamptz? | lease |

| last_error | text? | redacted error |

## 52. service_requests

Future paid assistance (P1)

| Column | Type | Meaning / example |

| --- | --- | --- |

| community_id | UUID | scope |

| deal_id | UUID? | related sale |

| requested_by | UUID | resident |

| service_type | varchar(50) | TRANSPORT |

| description | text | Move sofa |

| preferred_at | timestamptz? | requested time |

| requirements | jsonb | private requirements |

| status | varchar(30) | QUOTE_REQUESTED |

## 53. service_quotes

Future service pricing

| Column | Type | Meaning / example |

| --- | --- | --- |

| service_request_id | UUID | request |

| provider_id | UUID | provider |

| provider_amount | numeric(12,2) | 80 |

| platform_fee | numeric(12,2) | 10 |

| tax_amount | numeric(12,2) | 0 illustrative |

| total_amount | numeric(12,2) | 90 |

| currency | char(3) | AED |

| status | varchar(30) | ACCEPTED |

| valid_until | timestamptz | quote expiry |

## 54. provider_enquiries

Commercial enquiry lifecycle routed to assigned admin handler (no direct provider login in MVP)

| Column | Type | Meaning / example |

| --- | --- | --- |

| public_id | varchar(26) | ENQ-1001 |

| community_id | UUID | scope |

| listing_id | UUID | published provider/offer listing |

| provider_id | UUID | external provider |

| requester_user_id | UUID | resident |

| assigned_handler_id | UUID | community admin handler |

| preferred_contact_time | text? | weekday evenings |

| message | text | Request quote for 2BR move |

| status | varchar(30) | OPEN, IN_PROGRESS, QUOTED, CLOSED, CANCELLED |

| closure_reason | varchar(40)? | RESOLVED, OFFER_EXPIRED, CONSENT_WITHDRAWN |

| closed_at | timestamptz? | closure time |

The [data integrity contract](05_Data_Integrity.md) extends this logical dictionary with per-submission reuse permission, immutable listing revisions, command receipts, appointment occupancy, single pending proposal caps, unit-collision advisory checks and durable job fencing. Read the original tables together with those amendments.

## 4. Constraints, indexes and state transitions

Unique membership (community_id,user_id); advisory collision flag on active/pending/suspended (community_id, normalized building_name, unit_number); role grants by scope; unique active resident conversation (community, listing, buyer); unique persistent support thread (community, requester); participant (conversation,user); favorite (user,listing); message retry (conversation,sender,client_message_id); max 1 active PENDING offer and max 1 active PROPOSED deal per conversation; cover image partial unique; guideline version and acceptance unique; deal confirmation (deal,participant_type). Prevent cross-community reference mismatch and require exactly one verification-document owner. Listing owner rules depend on source. Price nonnegative; free zero; quantity = 1 in MVP; end > start; deadlines valid; no self-deal. Lock conversation message edit/deletion while an active deal or open report exists.

Partial unique index deals(listing_id) WHERE status IN (RESERVED, PICKUP_SCHEDULED, CONFIRMATION_PENDING, DISPUTED). In a transaction lock listing FOR UPDATE, validate membership, proposal and stock, activate accepted deal, update listing, append history and enqueue notification. Do not release if handover claimed/disputed. Index feed (community_id,status,published_at DESC,id DESC), category, seller, collect_by, expiry, participant inbox last activity, job run_at, audit and unread notifications; PostgreSQL FTS and pg_trgm optional.

| Entity | States |

| --- | --- |

| Listing | DRAFT, PENDING_REVIEW, PUBLISHED, RESERVED, SOLD, EXPIRED, REJECTED, WITHDRAWN, EXTERNALLY_SOLD, ARCHIVED |

| Moderation | PENDING, UNDER_REVIEW, CHANGES_REQUESTED, APPROVED, REJECTED |

| Conversation | ACTIVE, CLOSED, BLOCKED; personal archive independent |

| Offer | PENDING, ACCEPTED, DECLINED, COUNTERED, EXPIRED, WITHDRAWN |

| Appointment | PROPOSED, CONFIRMED, RESCHEDULED, COMPLETED, CANCELLED, NO_SHOW, EXPIRED |

| Deal | PROPOSED, RESERVED, PICKUP_SCHEDULED, CONFIRMATION_PENDING, COMPLETED, CANCELLED, NO_SHOW, DISPUTED, UNCONFIRMED |

| Payment | AWAITING_CONFIRMATION, BUYER_REPORTED, SELLER_REPORTED, MUTUALLY_CONFIRMED, NOT_REQUIRED, DISPUTED, CANCELLED |

| Support | OPEN, ASSIGNED, IN_PROGRESS, WAITING_FOR_RESIDENT, ESCALATED, RESOLVED, CLOSED, REOPENED |

## 5. Rule evaluation

NestJS moderation service with independent membership, media, platform policy, trust, category, reports, price threshold and material-change rules. Result {ruleCode, passed, action: ALLOW|REVIEW|REJECT, reason}. Mandatory rules cannot be disabled. REJECT > REVIEW > ALLOW; manual mode always routes eligible posts to human review; auto/hybrid publish only when enabled and eligible. Regulated/provider listings manual. Unexpected failure routes to review. No generic BRMS or visual condition builder in MVP. Persist config version, rule version and reasons; audit changes and overrides. Suggested trust minimum 2 and price threshold AED 2,000; validate with pilot.

## 6. API contracts and background work

| Module | REST actions / events |

| --- | --- |

| Auth and community | POST /auth/otp/request, /verify, /refresh, /logout; GET /invitations/:token; POST /invitations/redeem; GET /communities/current |

| Listings/media | GET/POST /listings; GET/PATCH /listings/:id; POST /:id/submit, /withdraw, /mark-sold; POST /media/upload-url, /media/:id/complete; favorites |

| Inbox | GET/POST /conversations; GET/POST /conversations/:id/messages; POST /:id/read, /archive; socket conversation:join, message:send, message:received, inbox:updated |

| Offers and appointments | POST /conversations/:id/offers, /appointments; POST /offers/:id/accept, /counter, /decline; /appointments/:id/confirm, /cancel |

| Deals | POST /conversations/:id/deals; POST /deals/:id/accept, /cancel, /confirm; GET /deals; offer:updated, appointment:updated, deal:updated |

| Availability/privacy | GET/PUT /users/me/availability; GET /listings/:id/chat-availability; PATCH /users/me/preferences; authorized admin reveal endpoint with reason |

| Support/admin | POST /support/cases; PATCH /admin/support/:id/assign, /resolve, /escalate (explicit transitions); POST /reports; /admin/listings/:id/review; GET/PUT /admin/moderation/settings; GET /admin/analytics |

| Platform | POST /platform/communities; grant/revoke scoped roles; global categories and policy; audit |

Jobs: reservation expiry every minute; listing expiry and pickup reminders every five minutes; confirmation and enquiry reminders every 15 minutes; orphaned media, membership lease expiry/renewal reminders, and provider license/reuse-consent expiry unpublish daily; media, active socket eviction (on suspension/block), and notification jobs on event. Use lease/locking and dedup, no duplicate transitions. Proposed acceptance 2h, regular reservation 24h, urgent 2h, pickup reminder 1h, unconfirmed review 24h; configurable and never exceed collection deadline.

## 7. Metrics and example records

Example: LST-1001 sofa AED 350; CONV-001 buyer offers AED 300; OFR-002 counter AED 325; APT-001 pickup; DL-1001 reserved; buyer and seller independently confirm AED 325; PAY-1001 mutually confirmed; listing SOLD. Confirmed reported GMV AED 325, platform revenue AED 0. Unconfirmed, external and disputed sales excluded from confirmed GMV. Track conversion by publication cohort, urgent success, time to sell, no-show, support SLA, moderation automation and demand for services.

Implementation caveat: this is a logical data dictionary, not a tested migration. Resolve nullable constraints, exact legal retention, OTP provider, storage region, fee and tax treatment, and compliance gates before deployment. Run migration and integration tests before production.