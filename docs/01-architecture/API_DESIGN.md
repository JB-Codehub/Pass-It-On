# API v1 contract
All routes under `/api/v1`. Server session cookie; origin and CSRF protection for authenticated mutations; authenticated scope derived from resource/session. JSON body; `version` for edits/status where supported; target idempotency key for create commands; error {code,message,fieldErrors?,requestId?}. Starter uses 200 responses for successful operations; target 201 on create may be decided. Lists must eventually paginate; starter bounded list only. No credentials/PII in logs.

| Method | Route | Body / query | Actor |
|---|---|---|---|
| POST | /auth/register | token,name,phone,password,confirmPassword,residentType,building,unit (resident only) | invited |
| POST | /auth/login | phone,password | guest |
| GET | /auth/me | none | authenticated |
| POST | /auth/logout | none | authenticated |
| GET | /profile | none | authenticated account owner |
| POST | /profile | version, name, optional photo or explicit removal, optional current/new/confirmation password bundle | authenticated account owner with CSRF. Staff password changes require verified staff authentication. |
| POST | /auth/passkey-register-options | password | authenticated |
| POST | /auth/passkey-register-verify | challengeId,response,label | authenticated |
| POST | /auth/passkey-options | phone | guest |
| POST | /auth/passkey-verify | challengeId,response | guest |
| GET/POST | /communities | create name,slug,city,description | Super Admin |
| PATCH/DELETE | /communities/{id} | version, edit fields or archive | Super Admin |
| PATCH | /communities/{id}/status | version,status | Super Admin |
| GET/POST | /admins | create name,phone,role,communityId | Super Admin |
| PATCH/DELETE | /admins/{id} | role or revoke | Super Admin |
| PATCH | /admins/{id}/status | status ACTIVE/SUSPENDED | Super Admin |
| POST | /invitations | communityId,maxUses | scoped staff |
| GET | /memberships | communityId | scoped staff |
| PATCH | /memberships/{id} | status,reason | scoped staff |
| GET/POST | /categories | communityId,manage; create name | resident/scoped staff |
| PATCH/DELETE | /categories/{id} | version,name or archive | scoped staff |
| PATCH | /categories/{id}/status | version,status,reason | scoped staff |
| GET/POST | /services | communityId,manage; create title,providerName,categoryId,description,priceType,priceAmount | resident read/staff write |
| PATCH/DELETE | /services/{id} | version, fields or archive | scoped staff |
| PATCH | /services/{id}/status | version,status | scoped staff |
| GET/POST | /listings | communityId,manage,mine; create title,description,categoryId,condition,priceType,priceAmount,collectBy,photos | authorized resident/staff |
| GET/PATCH/DELETE | /listings/{id} | communityId query for GET; version + edit fields for PATCH | owner edits, scoped reads |
| PATCH | /listings/{id}/submit | version | owner |
| PATCH | /listings/{id}/withdraw | version | owner |
| POST | /moderation/{id} | version,decision,reason,verifierId,checklist | scoped staff |
| GET | /verifiers | communityId | scoped staff |
| GET | /verifications | communityId,manage | assigned verifier/owner/staff |
| POST | /verifications/{id}/consent | explicit consent workflow | owner |
| POST | /verifications/{id}/inspect | results,notes | assigned verifier |
| POST | /verifications/{id}/approve or /reject | reason where required | scoped staff |
| GET | /media/{id} | authorized current listing media | scoped actor |

These paths correspond to starter source; request details and production security must be contract-tested. For exact implementation consult code snapshot, not included here.

## Planned endpoints
`GET/POST /conversations`, `POST /conversations/{id}/messages`, `POST /offers`, `POST /offers/{id}/respond`, `GET/POST /appointments`, `POST /appointments/{id}/respond|reschedule|cancel`, `POST /deals`, `POST /deals/{id}/accept|confirm|cancel|dispute`, `GET /deals`, `POST /services/{id}/enquiries`, `GET/PATCH /enquiries`, `GET/POST /support`, `GET /notifications`, `PATCH /notifications/{id}/read`, `GET/PATCH /profile`, `GET/POST /favorites`, `GET /reports`, `GET /audit`, `GET/POST /guidelines`, `GET/POST /providers`, `GET/POST /broker-intake`, P1 service requests/quotes and updates. Before implementation define DTO schema, allowed states, actor, scope, expected version, idempotency, transaction, events, output projection and negative tests for each.

## Pickup exceptions and dispute oversight

POST /workspace accepts scoped commands with the existing session, origin, CSRF and idempotency checks. report-missed-appointment requires conversationId, appointmentId and agree=true. open-handover-dispute requires conversationId, reservationId, reason (ITEM, CASH or OTHER) and a description of 1–1,000 trimmed characters. CASH requires a paid reservation. review-handover-dispute requires id (the reservation reference), version, decision (ESCALATE or RELEASE) and a reason. All three require communityId. Listing locks serialize successful changes with confirmation, cancellation, editing and competing reservations.

GET /workspace?mode=deals returns the scoped staff queue. The optional case parameter selects one authorized case and its description, staff decision and bounded chat transcript as it stood at the time of the report. The resident conversations projection includes missed, disputed and released outcomes without exposing staff review details.

## Saved items

GET /favorites?page=1 returns up to 24 active bookmarks from the approved resident's session community and a hasNext flag. Each row has listing_id, saved_at and item. item is null when the listing is no longer eligible in that community. POST /workspace with operation=set-saved-item requires communityId, listingId and a boolean saved, plus the standard session, CSRF, origin and idempotency checks. Removal can address an unavailable bookmark without reading its listing details.

## Post composer working drafts

GET /workspace?mode=compose-draft&draft=<id> returns the owner's active working draft and selected media. POST /workspace accepts save-compose-draft with the draft ID, current version, partial fields and optional replacement media. Version 0 creates the first snapshot and repeated successful writes advance the version. The approved resident and community come from the active session. Publication uses the existing submit or edit-listing command with an optional versioned workingDraft reference. The draft closes in the same transaction that submits the listing. A rollback keeps the working draft.
