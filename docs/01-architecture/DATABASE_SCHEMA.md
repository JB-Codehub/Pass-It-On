# PostgreSQL database schema — starter and target
The following SQL is the actual starter migration snapshot, not executed in this environment. It replaces conflicting old identity/category/listing definitions. It is not the full production schema. Preserve original source dictionary and integrity supplement in archive for planned entities. Do not run both schemas together. Add versioned migrations after reviewed design, not destructive resets.

```sql
BEGIN;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TABLE IF NOT EXISTS schema_migrations(version text PRIMARY KEY, applied_at timestamptz DEFAULT now());
CREATE TABLE users(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, phone text UNIQUE NOT NULL, email text, password_hash text, status text NOT NULL DEFAULT 'INVITED' CHECK(status IN ('INVITED','ACTIVE','SUSPENDED','ARCHIVED')), phone_verified_at timestamptz, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE communities(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, slug text UNIQUE NOT NULL, city text NOT NULL DEFAULT 'Dubai', description text, status text NOT NULL DEFAULT 'ACTIVE' CHECK(status IN ('ACTIVE','SUSPENDED','ARCHIVED')), currency char(3) NOT NULL DEFAULT 'AED', timezone text NOT NULL DEFAULT 'Asia/Dubai', version int NOT NULL DEFAULT 1, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE roles(code text PRIMARY KEY, scope text NOT NULL CHECK(scope IN ('PLATFORM','COMMUNITY')));
INSERT INTO roles VALUES ('SUPER_ADMIN','PLATFORM'),('COMMUNITY_ADMIN','COMMUNITY'),('PRODUCT_VERIFIER','COMMUNITY'),('BROKER_VERIFIER','COMMUNITY'),('MODERATOR','COMMUNITY');
CREATE TABLE user_role_assignments(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES users, role_code text NOT NULL REFERENCES roles, community_id uuid REFERENCES communities, assigned_by uuid REFERENCES users, assigned_at timestamptz DEFAULT now(), revoked_at timestamptz, suspended_at timestamptz, CHECK((role_code='SUPER_ADMIN')=(community_id IS NULL)));
CREATE UNIQUE INDEX role_platform_active ON user_role_assignments(user_id,role_code) WHERE community_id IS NULL AND revoked_at IS NULL;
CREATE UNIQUE INDEX role_community_active ON user_role_assignments(user_id,role_code,community_id) WHERE community_id IS NOT NULL AND revoked_at IS NULL;
CREATE TABLE community_memberships(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),community_id uuid NOT NULL REFERENCES communities,user_id uuid NOT NULL REFERENCES users,resident_type text NOT NULL CHECK(resident_type IN ('TENANT','OWNER','HOUSEHOLD')),building text NOT NULL,unit text NOT NULL,status text NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING','APPROVED','REJECTED','SUSPENDED','LEFT')),reason text,created_at timestamptz DEFAULT now(), UNIQUE(community_id,user_id));
CREATE TABLE invitations(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),community_id uuid REFERENCES communities, kind text NOT NULL CHECK(kind IN ('RESIDENT','STAFF')),user_id uuid REFERENCES users,token_hash text UNIQUE NOT NULL,max_uses int NOT NULL DEFAULT 1 CHECK(max_uses>0),use_count int NOT NULL DEFAULT 0 CHECK(use_count>=0 AND use_count<=max_uses),expires_at timestamptz NOT NULL,revoked_at timestamptz,created_by uuid REFERENCES users,CHECK((kind='RESIDENT' AND community_id IS NOT NULL AND user_id IS NULL) OR (kind='STAFF' AND user_id IS NOT NULL)));
CREATE TABLE sessions(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL REFERENCES users,token_hash text UNIQUE NOT NULL,csrf_token text NOT NULL,auth_method text NOT NULL CHECK(auth_method IN ('PASSWORD','PASSKEY')),expires_at timestamptz NOT NULL,revoked_at timestamptz,created_at timestamptz DEFAULT now());
CREATE TABLE passkeys(credential_id text PRIMARY KEY,user_id uuid NOT NULL REFERENCES users,public_key bytea NOT NULL,counter bigint NOT NULL DEFAULT 0,transports jsonb NOT NULL DEFAULT '[]',label text NOT NULL,created_at timestamptz DEFAULT now(),revoked_at timestamptz);
CREATE TABLE webauthn_challenges(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL REFERENCES users,session_id uuid REFERENCES sessions,kind text NOT NULL CHECK(kind IN ('REGISTER','AUTH')),challenge text NOT NULL,expires_at timestamptz NOT NULL,consumed_at timestamptz);
CREATE TABLE categories(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),community_id uuid NOT NULL REFERENCES communities,name text NOT NULL,normalized_name text NOT NULL,status text NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING','ACTIVE','REJECTED','ARCHIVED')),suggested_by uuid NOT NULL REFERENCES users,reviewed_by uuid REFERENCES users,reason text,version int NOT NULL DEFAULT 1,UNIQUE(community_id,normalized_name),UNIQUE(community_id,id));
CREATE TABLE services(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),community_id uuid NOT NULL REFERENCES communities,category_id uuid NOT NULL,provider_name text NOT NULL,title text NOT NULL,description text NOT NULL,price_type text NOT NULL CHECK(price_type IN ('FIXED','STARTING_FROM','QUOTE')),price_amount numeric(12,2),contact_note text,status text NOT NULL DEFAULT 'DRAFT' CHECK(status IN ('DRAFT','ACTIVE','INACTIVE','ARCHIVED')),handler_id uuid NOT NULL REFERENCES users,version int NOT NULL DEFAULT 1,created_at timestamptz DEFAULT now(),FOREIGN KEY(community_id,category_id) REFERENCES categories(community_id,id),CHECK((price_type='QUOTE' AND price_amount IS NULL) OR (price_type<>'QUOTE' AND price_amount>0)));
CREATE TABLE listings(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),community_id uuid NOT NULL REFERENCES communities,seller_id uuid NOT NULL REFERENCES users,category_id uuid NOT NULL,title text NOT NULL,description text NOT NULL,condition text NOT NULL,price_type text NOT NULL CHECK(price_type IN ('FIXED','NEGOTIABLE','FREE')),price_amount numeric(12,2) NOT NULL CHECK(price_amount>=0),collect_by timestamptz,status text NOT NULL DEFAULT 'DRAFT' CHECK(status IN ('DRAFT','PENDING_REVIEW','VERIFICATION_PENDING','PUBLISHED','REJECTED','WITHDRAWN','ARCHIVED','RESERVED','SOLD')),version int NOT NULL DEFAULT 1,moderation_reason text,created_at timestamptz DEFAULT now(),FOREIGN KEY(community_id,category_id) REFERENCES categories(community_id,id),UNIQUE(community_id,id),CHECK((price_type='FREE' AND price_amount=0) OR (price_type<>'FREE' AND price_amount>0)));
CREATE TABLE listing_revisions(listing_id uuid NOT NULL REFERENCES listings,version int NOT NULL,snapshot jsonb NOT NULL,created_at timestamptz DEFAULT now(),PRIMARY KEY(listing_id,version));
CREATE TABLE listing_media(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),listing_id uuid NOT NULL REFERENCES listings,version int NOT NULL, bytes bytea NOT NULL, content_type text NOT NULL,position int NOT NULL,UNIQUE(listing_id,version,position),FOREIGN KEY(listing_id,version) REFERENCES listing_revisions(listing_id,version));
CREATE TABLE moderation_decisions(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),listing_id uuid NOT NULL REFERENCES listings,version int NOT NULL,actor_id uuid NOT NULL REFERENCES users,decision text NOT NULL,reason text,created_at timestamptz DEFAULT now(),FOREIGN KEY(listing_id,version) REFERENCES listing_revisions(listing_id,version));
CREATE TABLE verification_requests(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),community_id uuid NOT NULL,listing_id uuid NOT NULL,listing_version int NOT NULL,verifier_id uuid NOT NULL REFERENCES users,assigned_by uuid NOT NULL REFERENCES users,status text NOT NULL CHECK(status IN ('ASSIGNED','CONSENTED','SUBMITTED','APPROVED','REJECTED','REVOKED')),checklist jsonb NOT NULL,results jsonb,notes text,consented_at timestamptz,inspected_at timestamptz,reviewed_by uuid REFERENCES users,reviewed_at timestamptz,valid_until timestamptz,FOREIGN KEY(community_id,listing_id) REFERENCES listings(community_id,id),FOREIGN KEY(listing_id,listing_version) REFERENCES listing_revisions(listing_id,version));
CREATE UNIQUE INDEX one_open_verification ON verification_requests(listing_id) WHERE status IN ('ASSIGNED','CONSENTED','SUBMITTED');
CREATE TABLE audit_logs(id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,actor_id uuid REFERENCES users,community_id uuid REFERENCES communities,action text NOT NULL,resource_id uuid,created_at timestamptz DEFAULT now());
CREATE INDEX listings_feed ON listings(community_id,status,created_at DESC,id);
INSERT INTO schema_migrations(version) VALUES('001_core');
COMMIT;
```

## Remaining target model (not migrated)
| Entity | Required fields and constraints |
|---|---|
| invitation_redemptions | invitation_id,user_id, redeemed_at; unique pair; capacity transactional |
| category_verification_policies | community_id, category_id, policy, checklist_version, enabled, changed_by; scoped FK; no fixed categories |
| verification_evidence / badge history | request_id, revision, media_id, visibility, created_at; restricted evidence and revision-bound badge history |
| user_preferences / availability_slots | user_id, privacy flags, day,start,end, timezone; own access |
| favourites | user_id,listing_id unique pair; authorized feed |
| conversations / participants / messages | community_id,listing_id,buyer_id, seller_id; unique active thread; participant FK; client_message_id dedup; private attachment |
| offers | conversation_id,listing_id,proposed_by,amount,currency,status,expiry,parent_offer_id; one pending |
| appointments | community_id,conversation_id,deal_id nullable,participants,type,starts_at,ends_at,status,version; confirmed occupancy across communities |
| deals | community_id,listing_id,revision,conversation_id,buyer_id,seller_id,agreed_amount,currency,status,reservation_expires_at,version; partial unique active hold |
| deal_confirmations / deal_payments | deal_id, participant_id, side, handover, cash reported, timestamp; unique side and correct participant; single financial fact |
| external_providers / provider_verification | community_id,display name,private contact,license/permit,decision,expiry; eligible provider references service |
| provider_enquiries | community_id,service_id,requester_id,handler_id,message,status,expiry |
| broker_source_groups / assignments / inbound_submissions / reuse_permissions | scoped group, verifier, source reference, allowed materials, consent validity; no scraping; unique source receipt |
| support_cases / reports | scoped resource, requester, assigned_staff, type, priority,status,reason; restricted evidence |
| notifications / outbox | recipient,event_id,version,dedup_key,status,lease,fence; enqueue after commit atomically |
| guidelines / versions / acceptance | scope,version,body,effective date; immutable acceptance |
| announcements | scope,title,body,start,end,status; P1 |
| service_requests / quotes | request,provider,description,amount,currency,expiry,status; P1 no settlement |
| command_receipts | actor,scope,operation,key,request_hash,result_ref; unique receipt; retries return original result |

## Integrity gates
Composite community FKs or checked scoped joins, partial unique active grants/holds, state constraints, version checks, transactional locking, idempotency receipts, audit, safe media, deletion restrictions. Complete provider clearance, evidence, phone recovery and contact verification, session revocation, pagination and policy-specific constraints before pilot. See archive/05_Data_Integrity(2).md for retained invariant details (old table names require migration mapping).
