# Pass It On — Database design

**Version:** 1.0 | **Date:** 25 November 2026 | **Status:** Working baseline — owner review required

## Status and conventions
Proposed logical schema, not an approved physical design or migration set. Source mentions 67 tables but does not provide their definitions. Build only the tables required for the current feature. Suggested conventions: UUID primary keys; timestamptz UTC; foreign keys; explicit state checks; created_at/updated_at where appropriate; numeric money amounts plus currency. All fields below are candidates.

| Entity | Candidate fields (PK = id unless noted; FK names reference parent) |
|---|---|
| users | id, auth_provider, auth_subject, phone, display_name, status, created_at, updated_at |
| communities | id, name, slug, status, settings jsonb, created_at, updated_at |
| memberships | id, community_id, user_id, status, approved_by_user_id, approved_at, expires_at |
| roles | id, code, scope |
| permissions | id, code |
| role_permissions | role_id, permission_id (composite PK) |
| role_assignments | id, user_id, role_id, community_id nullable |
| invitations | id, community_id, token_hash, created_by_user_id, expires_at, redeemed_at |
| categories | id, parent_id nullable, name, status |
| category_attributes | id, category_id, code, data_type, required |
| listings | id, community_id, seller_user_id, category_id, title, description, price numeric nullable, currency, status, version |
| listing_revisions | id, listing_id, revision_no, snapshot jsonb, created_by_user_id, created_at |
| listing_attribute_values | listing_id, attribute_id, value jsonb (composite PK) |
| media | id, community_id, owner_user_id, object_key, content_type, size_bytes, status |
| listing_media | listing_id, media_id, sort_order (composite PK) |
| moderation_decisions | id, listing_revision_id, moderator_user_id, decision, reason, created_at |
| favorites | user_id, listing_id, created_at (composite PK) |
| conversations | id, community_id, listing_id nullable, created_at |
| conversation_participants | conversation_id, user_id, last_read_message_id nullable (composite PK) |
| messages | id, conversation_id, sender_user_id, body, client_message_id, created_at |
| availability_slots | id, user_id, community_id, starts_at, ends_at |
| offers | id, listing_id, conversation_id, proposer_user_id, amount, currency, status, parent_offer_id nullable, expires_at |
| deals | id, community_id, listing_id, accepted_offer_id, buyer_user_id, seller_user_id, status, version |
| reservations | id, listing_id, deal_id, status, expires_at |
| appointments | id, deal_id, starts_at, ends_at, status, location_text |
| deal_confirmations | id, deal_id, user_id, confirmation_type, confirmed_at |
| disputes | id, deal_id, opened_by_user_id, reason, status, resolution |
| notifications | id, user_id, type, payload jsonb, read_at, created_at |
| push_subscriptions | id, user_id, endpoint, encrypted_keys, status |
| support_cases | id, community_id, opened_by_user_id, subject, status, assigned_user_id |
| reports | id, community_id, reporter_user_id, target_type, target_id, reason, status |
| providers | id, owner_user_id, name, provider_type, status |
| provider_verifications | id, provider_id, reviewer_user_id, status, evidence_media_id |
| provider_community_permissions | provider_id, community_id, status (composite PK) |
| enquiries | id, community_id, provider_id, requester_user_id, message, status |
| service_requests | id, enquiry_id, requester_user_id, status, details jsonb |
| audit_events | id, actor_user_id nullable, community_id nullable, action, resource_type, resource_id, metadata jsonb, created_at |
| outbox_events | id, event_type, aggregate_id, payload jsonb, created_at, processed_at |
| jobs | id, type, payload jsonb, status, attempts, run_at, locked_until, last_error |
| idempotency_keys | id, user_id, operation, key, request_hash, response jsonb, expires_at |
| schema_migrations | version (PK), checksum, applied_at |

## Relationships
```mermaid
erDiagram
 USERS ||--o{ MEMBERSHIPS : joins
 COMMUNITIES ||--o{ MEMBERSHIPS : contains
 COMMUNITIES ||--o{ LISTINGS : scopes
 USERS ||--o{ LISTINGS : creates
 CATEGORIES ||--o{ LISTINGS : classifies
 LISTINGS ||--o{ LISTING_REVISIONS : versions
 LISTINGS ||--o{ OFFERS : receives
 LISTINGS ||--o{ DEALS : produces
 DEALS ||--o{ APPOINTMENTS : schedules
 DEALS ||--o{ RESERVATIONS : holds
 DEALS ||--o{ DEAL_CONFIRMATIONS : records
 CONVERSATIONS ||--o{ MESSAGES : contains
 CONVERSATIONS ||--o{ CONVERSATION_PARTICIPANTS : grants
 DEALS ||--o{ DISPUTES : may_have
```

## Constraints and indexes (proposed)
Unique external identity (auth_provider, auth_subject); unique membership (community_id,user_id); unique community slug; unique listing revision number; unique client message ID per sender/conversation; unique idempotency key per user/operation. Partial unique index for active reservation per listing if one-item sale model approved. Index listings by community/status/created_at, messages by conversation/created_at/id, jobs by status/run_at. Enforce tenant-consistent relationships with composite foreign keys where practical plus application authorization. Use explicit deletion/retention policy; avoid cascading transaction history without review.

## Engineering sequence
Neon roles (migration and runtime), pool, query executor, transaction manager, migration runner, integration tests. First migration only after community/identity use cases are defined. Final types, nullability, state enums, constraints, indexes and SQL DDL remain to be reviewed per module.
