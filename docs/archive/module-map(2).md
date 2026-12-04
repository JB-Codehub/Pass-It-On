# Module ownership

| Module | Scope |
|---|---|
| `identity` | users, otp_challenges, user_sessions; OTP (login & phone change), refresh rotation, admin MFA, global identity |
| `authorization` | roles, permissions, role_permissions, user_role_assignments; scoped grants and policy decisions |
| `communities` | communities; lifecycle, configuration, feature flags |
| `memberships` | community_memberships; approval, unit-collision advisory, lease renewal, suspension, leave and exit |
| `invitations` | community_invitations, invitation redemption records; token redemption and capacity |
| `profiles` | user_preferences, user_availability_settings, user_availability_slots; own preferences and chat hours |
| `categories` | categories; global and community category definitions |
| `media` | media_assets; private upload, processing, authorization, cleanup |
| `listings` | listings, listing_media, listing_availability, listing_status_history, listing_revisions; draft/public revision, feed, inventory |
| `favorites` | listing_favourites; saved listings |
| `moderation` | community_moderation_settings, moderation_decisions; revision-bound approval and rule strategy |
| `conversations` | conversations, conversation_participants, conversation_messages, message_attachments, user_blocks; durable chat and participant authorization |
| `offers` | offers; immutable offers and counteroffers |
| `appointments` | appointments, participant occupancy; confirmation, reschedule, overlap checks |
| `deals` | deals, deal_confirmations, deal_payments, deal_status_history; reservation, handover, cash summary and safe release |
| `providers` | external_providers, verification_documents; external profile and verification |
| `broker-intake` | inbound_submissions, inbound_submission_media, broker_source_groups, broker_group_assignments, reuse_permissions, permission_media; assigned source and consent workflow |
| `provider-enquiries` | provider_enquiries, provider_enquiry_messages; commercial enquiry lifecycle routed to assigned admin handler |
| `reports` | reports, report_media; abuse and no-show reports |
| `support` | support_cases, support_case_notes, support_case_history; case workflow and scoped support thread |
| `notifications` | notifications; recipient-level deduplication, preferences and delivery |
| `announcements` | announcements, announcement_reads; P1 updates |
| `guidelines` | guidelines, guideline_versions, guideline_acceptances; versioned rules |
| `analytics` | read-only reporting queries, distinct completed deals, GMV not revenue |
| `experiments` | experiments, experiment_assignments, experiment_events; deterministic A/B bucketing & conversion stats |
| `platform-admin` | platform orchestration and scoped oversight; calls owning module facades |
| `community-admin` | local operations action queue and orchestration; calls owning module facades |
| `service-requests` | service_requests, service_quotes; P1/P2 transport and packing, separate settlement |
| `audit` | audit_logs, sensitive_access_logs; append-only actions and sensitive reveals |
| `health` | liveness/readiness; sanitized dependency status |

Build order: foundation → identity/authorization/communities → invitations/memberships → media/categories/listings/moderation → conversations/offers/appointments/deals → support/reports/analytics → commercial and P1 features according to approved scope. Cross-module writes use explicit orchestration and shared transaction context; avoid cyclic imports.
