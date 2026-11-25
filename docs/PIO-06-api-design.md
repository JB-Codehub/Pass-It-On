# Pass It On — API design

**Version:** 1.0 | **Date:** 25 November 2026 | **Status:** Working baseline — owner review required

## Proposed contract conventions
REST JSON under /api/v1; Bearer access token; server-derived actor and verified community context; Swagger documentation. Use cursor pagination for growing feeds and messages. All routes below are candidates, not implemented endpoints.

| Method | Route | Purpose |
|---|---|---|
| GET | /health/live | Process liveness |
| GET | /health/ready | Dependency readiness |
| GET | /api/v1/me | Current application identity |
| POST | /api/v1/communities | Create community |
| PATCH | /api/v1/communities/:id | Configure community |
| POST | /api/v1/communities/:id/admins | Assign admin |
| POST | /api/v1/communities/:id/invitations | Create invitation |
| POST | /api/v1/invitations/redeem | Request membership |
| PATCH | /api/v1/memberships/:id | Membership decision |
| GET, POST | /api/v1/communities/:id/listings | Feed / create |
| GET, PATCH | /api/v1/listings/:id | Detail / revise |
| POST | /api/v1/listings/:id/submit | Submit for moderation |
| POST | /api/v1/listings/:id/moderation-decisions | Approve/reject |
| POST | /api/v1/media/upload-intents | Authorized upload |
| PUT, DELETE | /api/v1/me/favorites/:listingId | Favorite / remove |
| POST | /api/v1/conversations | Start conversation |
| GET, POST | /api/v1/conversations/:id/messages | History / send |
| POST | /api/v1/listings/:id/offers | Make offer |
| POST | /api/v1/offers/:id/accept | Accept and reserve |
| POST | /api/v1/offers/:id/counter | Counteroffer |
| POST | /api/v1/deals/:id/appointments | Schedule |
| POST | /api/v1/deals/:id/confirmations | Confirm cash/handover |
| POST | /api/v1/deals/:id/cancel | Cancel deal |
| POST | /api/v1/deals/:id/disputes | Open dispute |
| GET | /api/v1/me/notifications | Notifications |
| POST | /api/v1/support-cases | Support request |

## Example: create community (illustrative)
Request: POST /api/v1/communities; Authorization: Bearer <token>; JSON {"name":"Example Community","slug":"example-community"}. Response 201: {"id":"<uuid>","name":"Example Community","slug":"example-community","status":"inactive"}. Initial status is proposed, not confirmed.

## Error contract
Proposed JSON fields: code, message, traceId, optional validation details. 400 invalid input; 401 absent/invalid authentication; 403 forbidden; 404 missing or concealed resource; 409 conflict; 429 rate limit; 500 unexpected failure. Never expose SQL, tokens or stack traces.

## Real-time
Authorize socket connection and room joins; derive room membership server-side; persist messages before broadcasting; deduplicate using client message ID; fetch missed messages after reconnect. Proposed events: message.created, conversation.updated, deal.updated. Event payloads and versioning pending.
