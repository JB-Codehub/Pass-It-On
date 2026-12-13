# Page registry
This registry records target pages and routes. Use the [screen gallery](14-screen-gallery/README.md) for the currently reachable screens, the actual menu paths, and desktop and mobile images. A working tab or dialog can cover part of a target page before its dedicated route is implemented.
| ID | Page | Route | Role | Status |
|---|---|---|---|---|
| UX-01 | [WELCOME](pages/UX-01_WELCOME.md) | `/` | Guest | Implemented |
| UX-02 | [INVITATION](pages/UX-02_INVITATION.md) | `/join/[token]` | Guest | Starter source; partial/unverified |
| UX-03 | [LOGIN](pages/UX-03_LOGIN.md) | `/login` | Guest | Starter source; partial/unverified |
| UX-04 | [DEVICE_SECURITY](pages/UX-04_DEVICE_SECURITY.md) | `/security` | Authenticated | Starter source; partial/unverified |
| UX-05 | [REGISTER](pages/UX-05_REGISTER.md) | `/register` | Invited user | Starter source; partial/unverified |
| UX-06 | [MEMBERSHIP_STATUS](pages/UX-06_MEMBERSHIP_STATUS.md) | `/pending` | Pending resident | Planned |
| UX-07 | [RESIDENT_HOME](pages/UX-07_RESIDENT_HOME.md) | `/marketplace/home` | Approved resident | Starter source; partial/unverified |
| UX-08 | [MARKETPLACE](pages/UX-08_MARKETPLACE.md) | `/marketplace` | Approved resident | Starter source; partial/unverified |
| UX-09 | [LISTING_DETAILS](pages/UX-09_LISTING_DETAILS.md) | `/listing/[id]` | Approved resident | Starter source; partial/unverified |
| UX-10 | [CREATE_LISTING](pages/UX-10_CREATE_LISTING.md) | `/sell` | Approved resident | Starter source; partial/unverified |
| UX-11 | [MY_LISTINGS](pages/UX-11_MY_LISTINGS.md) | `/my-listings` | Resident | Starter source; partial/unverified |
| UX-12 | [SAVED_ITEMS](pages/UX-12_SAVED_ITEMS.md) | `/saved` | Approved resident | Implemented locally |
| UX-13 | [INBOX](pages/UX-13_INBOX.md) | `/inbox` | Resident | Planned |
| UX-14 | [CONVERSATION](pages/UX-14_CONVERSATION.md) | `/inbox/[id]` | Participant | Planned |
| UX-15 | [APPOINTMENTS](pages/UX-15_APPOINTMENTS.md) | `/activity?tab=appointments` | Participant | Planned |
| UX-16 | [TRANSACTIONS](pages/UX-16_TRANSACTIONS.md) | `/activity?tab=transactions` | Participant | Planned |
| UX-17 | [COMMUNITY_SUPPORT](pages/UX-17_COMMUNITY_SUPPORT.md) | `/inbox/support` | Resident | Planned |
| UX-18 | [NOTIFICATIONS](pages/UX-18_NOTIFICATIONS.md) | `/notifications` | Authenticated | Planned |
| UX-19 | [PROFILE](pages/UX-19_PROFILE.md) | `/profile` | Authenticated resident and staff | Own profile details, photo and password settings |
| UX-20 | [OFFERS_SERVICES](pages/UX-20_OFFERS_SERVICES.md) | `/offers` | Approved resident | Starter source; partial/unverified |
| UX-21 | [COMMUNITY_UPDATES](pages/UX-21_COMMUNITY_UPDATES.md) | `/community/updates` | Resident | Planned |
| UX-22 | [GUIDELINES](pages/UX-22_GUIDELINES.md) | `/community/guidelines` | Resident | Planned |
| UX-23 | [COMMUNITY_ADMIN_DASHBOARD](pages/UX-23_COMMUNITY_ADMIN_DASHBOARD.md) | `/admin` | Community Admin | Starter source; partial/unverified |
| UX-24 | [INVITATIONS](pages/UX-24_INVITATIONS.md) | `/admin/invitations` | Community Admin | Starter source; partial/unverified |
| UX-25 | [RESIDENTS](pages/UX-25_RESIDENTS.md) | `/admin/residents` | Community Admin | Starter source; partial/unverified |
| UX-26 | [MODERATION](pages/UX-26_MODERATION.md) | `/admin/moderation` | Community Admin | Starter source; partial/unverified |
| UX-27 | [MODERATION_SETTINGS](pages/UX-27_MODERATION_SETTINGS.md) | `/admin/moderation/settings` | Community Admin | Planned |
| UX-28 | [PROVIDERS](pages/UX-28_PROVIDERS.md) | `/admin/providers` | Community Admin | Planned |
| UX-29 | [BROKER_INTAKE](pages/UX-29_BROKER_INTAKE.md) | `/admin/inbound` | Community Admin | Planned |
| UX-30 | [PROVIDER_POST](pages/UX-30_PROVIDER_POST.md) | `/admin/listings/new` | Community Admin | Planned |
| UX-31 | [SUPPORT_DESK](pages/UX-31_SUPPORT_DESK.md) | `/admin/support` | Community Admin | Planned |
| UX-32 | [ENQUIRIES](pages/UX-32_ENQUIRIES.md) | `/admin/enquiries` | Community Admin | Planned |
| UX-33 | [DEAL_OVERSIGHT](pages/UX-33_DEAL_OVERSIGHT.md) | `/admin/deals` | Community Admin | Planned |
| UX-34 | [REPORTS](pages/UX-34_REPORTS.md) | `/admin/reports` | Community Admin | Planned |
| UX-35 | [CATEGORIES](pages/UX-35_CATEGORIES.md) | `/admin/categories` | Community Admin | Starter source; partial/unverified |
| UX-36 | [ADMIN_UPDATES](pages/UX-36_ADMIN_UPDATES.md) | `/admin/updates` | Community Admin | Planned |
| UX-37 | [ADMIN_GUIDELINES](pages/UX-37_ADMIN_GUIDELINES.md) | `/admin/guidelines` | Community Admin | Planned |
| UX-38 | [AUDIT](pages/UX-38_AUDIT.md) | `/admin/audit` | Community Admin | Planned |
| UX-39 | [BROKER_GROUPS](pages/UX-39_BROKER_GROUPS.md) | `/verifier/groups` | Broker Verifier | Planned |
| UX-40 | [MANUAL_INTAKE](pages/UX-40_MANUAL_INTAKE.md) | `/verifier/intake` | Broker Verifier | Planned |
| UX-41 | [BROKER_EVIDENCE](pages/UX-41_BROKER_EVIDENCE.md) | `/verifier/intake/[id]/permission` | Broker Verifier | Planned |
| UX-42 | [BROKER_DRAFT](pages/UX-42_BROKER_DRAFT.md) | `/verifier/drafts/[id]` | Broker Verifier | Planned |
| UX-43 | [BROKER_SUBMISSIONS](pages/UX-43_BROKER_SUBMISSIONS.md) | `/verifier/submissions` | Broker Verifier | Planned |
| UX-44 | [MODERATOR_QUEUE](pages/UX-44_MODERATOR_QUEUE.md) | `/moderation/assigned` | Moderator | Planned |
| UX-45 | [PLATFORM_DASHBOARD](pages/UX-45_PLATFORM_DASHBOARD.md) | `/platform` | Super Admin | Planned |
| UX-46 | [COMMUNITIES](pages/UX-46_COMMUNITIES.md) | `/platform/communities` | Super Admin | Starter source; partial/unverified |
| UX-47 | [COMMUNITY_DETAILS](pages/UX-47_COMMUNITY_DETAILS.md) | `/platform/communities/[id]` | Super Admin | Planned |
| UX-48 | [ADMINISTRATORS](pages/UX-48_ADMINISTRATORS.md) | `/platform/admins` | Super Admin | Starter source; partial/unverified |
| UX-49 | [PLATFORM_ROLES](pages/UX-49_PLATFORM_ROLES.md) | `/platform/roles` | Super Admin | Planned |
| UX-50 | [PLATFORM_PERMISSIONS](pages/UX-50_PLATFORM_PERMISSIONS.md) | `/platform/permissions` | Super Admin | Planned |
| UX-51 | [PLATFORM_USERS](pages/UX-51_PLATFORM_USERS.md) | `/platform/users` | Super Admin | Planned |
| UX-52 | [PLATFORM_CATEGORIES](pages/UX-52_PLATFORM_CATEGORIES.md) | `/platform/categories` | Super Admin | Planned |
| UX-53 | [PLATFORM_POLICIES](pages/UX-53_PLATFORM_POLICIES.md) | `/platform/policies` | Super Admin | Planned |
| UX-54 | [PLATFORM_PROVIDERS](pages/UX-54_PLATFORM_PROVIDERS.md) | `/platform/providers` | Super Admin | Planned |
| UX-55 | [PLATFORM_CASES](pages/UX-55_PLATFORM_CASES.md) | `/platform/cases` | Super Admin | Planned |
| UX-56 | [PLATFORM_ANALYTICS](pages/UX-56_PLATFORM_ANALYTICS.md) | `/platform/analytics` | Super Admin | Planned |
| UX-57 | [PLATFORM_FEATURES](pages/UX-57_PLATFORM_FEATURES.md) | `/platform/features` | Super Admin | Planned |
| UX-58 | [PLATFORM_SETTINGS](pages/UX-58_PLATFORM_SETTINGS.md) | `/platform/settings` | Super Admin | Planned |
| UX-59 | [PLATFORM_AUDIT](pages/UX-59_PLATFORM_AUDIT.md) | `/platform/audit` | Super Admin | Planned |
| UX-60 | [PLATFORM_LOGIN](pages/UX-60_PLATFORM_LOGIN.md) | `/login` | Super Admin | Starter source; partial/unverified |
| UX-61 | [CREATE_COMMUNITY](pages/UX-61_CREATE_COMMUNITY.md) | `/platform/communities/new` | Super Admin | Planned |
| UX-62 | [SERVICES](pages/UX-62_SERVICES.md) | `/admin/services` | Community Admin | Starter source; partial/unverified |
| UX-63 | [CATEGORY_SUGGESTIONS](pages/UX-63_CATEGORY_SUGGESTIONS.md) | `/categories` | Resident | Starter source; partial/unverified |
| UX-64 | [EDIT_LISTING](pages/UX-64_EDIT_LISTING.md) | `/listing/[id]/edit` | Resident | Starter source; partial/unverified |
| UX-65 | [PRODUCT_VERIFIERS](pages/UX-65_PRODUCT_VERIFIERS.md) | `/admin/verifiers` | Community Admin | Planned |
| UX-66 | [VERIFICATION_QUEUE](pages/UX-66_VERIFICATION_QUEUE.md) | `/admin/verifications` | Community Admin | Starter source; partial/unverified |
| UX-67 | [PRODUCT_VERIFIER](pages/UX-67_PRODUCT_VERIFIER.md) | `/product-verifier` | Product Verifier | Starter source; partial/unverified |
| UX-68 | [MY_VERIFICATIONS](pages/UX-68_MY_VERIFICATIONS.md) | `/my-verifications` | Resident | Starter source; partial/unverified |
| UX-69 | [VERIFICATION_DETAIL](pages/UX-69_VERIFICATION_DETAIL.md) | `/my-verifications/[id]` | Resident | Planned |
| UX-70 | [SECURITY_SETTINGS](pages/UX-70_SECURITY_SETTINGS.md) | `/security` | Authenticated | Starter source; partial/unverified |
| UX-71 | [PRIVACY_SETTINGS](pages/UX-71_PRIVACY_SETTINGS.md) | `/profile/privacy` | Resident | Planned |
| UX-72 | [COMMUNITY_SETTINGS](pages/UX-72_COMMUNITY_SETTINGS.md) | `/admin/settings` | Community Admin | Planned |
| UX-73 | [ADMIN_ANALYTICS](pages/UX-73_ADMIN_ANALYTICS.md) | `/admin/analytics` | Community Admin | Planned |
| UX-74 | [ADMIN_LISTINGS](pages/UX-74_ADMIN_LISTINGS.md) | `/admin/listings` | Community Admin | Planned |
| UX-75 | [ACCOUNT_HOME](pages/UX-75_ACCOUNT_HOME.md) | `/home` | Authenticated | Starter source; partial/unverified |
| UX-76 | [OFFLINE](pages/UX-76_OFFLINE.md) | `/offline` | Authenticated | Planned |
| UX-77 | [FORBIDDEN](pages/UX-77_FORBIDDEN.md) | `/403` | Authenticated | Planned |
| UX-78 | [NOT_FOUND](pages/UX-78_NOT_FOUND.md) | `/404` | Any | Planned |
| UX-79 | [SERVER_ERROR](pages/UX-79_SERVER_ERROR.md) | `/500` | Any | Planned |
| UX-80 | [SERVICE_REQUEST](pages/UX-80_SERVICE_REQUEST.md) | `/services/request` | Resident | Planned |
| UX-81 | [SERVICE_QUOTATION](pages/UX-81_SERVICE_QUOTATION.md) | `/admin/service-quotes` | Community Admin | Planned |
