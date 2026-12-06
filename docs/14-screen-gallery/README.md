# Pass It On screen gallery

56 screens and representative workflow states, each captured at 1440px desktop and 390px mobile.

The public access, resident and administration sections show the running local app with isolated synthetic data. The design references use built-in reference fixtures. Invitation credentials and QR codes are masked. Screenshots record visible states at capture time.

The [page registry](../PAGE_REGISTRY.md) lists the target routes and remaining screens. Several working views open as tabs, dialogs or panels inside the resident or staff workspace. The **Open in the app** column shows those entry points. Pages still planned have no screenshots.

## Public access

| Screen or state | Open in the app | Desktop | Mobile |
| --- | --- | --- | --- |
| Public welcome | / | [Desktop](images/welcome-desktop.jpg) | [Mobile](images/welcome-mobile.jpg) |
| Sign in and password visibility | /login | [Desktop](images/login-desktop.jpg) | [Mobile](images/login-mobile.jpg) |
| Inline sign-in error | /login → Invalid credentials | [Desktop](images/sign-in-error-desktop.jpg) | [Mobile](images/sign-in-error-mobile.jpg) |
| Rate-limit warning | /login → Too many attempts | [Desktop](images/sign-in-warning-desktop.jpg) | [Mobile](images/sign-in-warning-mobile.jpg) |
| Staff passkey prompt | /staff-security (prompt only) | [Desktop](images/staff-passkey-desktop.jpg) | [Mobile](images/staff-passkey-mobile.jpg) |
| Sign-in required | Protected market, HTTP 401 | [Desktop](images/sign-in-required-desktop.jpg) | [Mobile](images/sign-in-required-mobile.jpg) |
| Unavailable invitation | /join/[token] | [Desktop](images/invalid-invite-desktop.jpg) | [Mobile](images/invalid-invite-mobile.jpg) |
| Page not found | Unknown route, HTTP 404 | [Desktop](images/not-found-desktop.jpg) | [Mobile](images/not-found-mobile.jpg) |
| Invitation and resident registration | /join/[token] | [Desktop](images/resident-registration-desktop.jpg) | [Mobile](images/resident-registration-mobile.jpg) |
| Pending membership | /pending | [Desktop](images/pending-membership-desktop.jpg) | [Mobile](images/pending-membership-mobile.jpg) |
| Membership access restricted | Protected market, HTTP 403 | [Desktop](images/community-access-restricted-desktop.jpg) | [Mobile](images/community-access-restricted-mobile.jpg) |

## Resident workspace

| Screen or state | Open in the app | Desktop | Mobile |
| --- | --- | --- | --- |
| Resident home | /marketplace/home | [Desktop](images/resident-home-desktop.jpg) | [Mobile](images/resident-home-mobile.jpg) |
| Marketplace results | /marketplace | [Desktop](images/marketplace-desktop.jpg) | [Mobile](images/marketplace-mobile.jpg) |
| Expanded marketplace filters | Marketplace → Filters | [Desktop](images/marketplace-filters-desktop.jpg) | [Mobile](images/marketplace-filters-mobile.jpg) |
| Listing details and gallery | Marketplace → listing | [Desktop](images/listing-details-desktop.jpg) | [Mobile](images/listing-details-mobile.jpg) |
| Saved items | /saved or resident menu → Saved items | [Desktop](images/saved-items-desktop.jpg) | [Mobile](images/saved-items-mobile.jpg) |
| Unavailable saved item | Saved items → Unavailable listing | [Desktop](images/saved-unavailable-desktop.jpg) | [Mobile](images/saved-unavailable-mobile.jpg) |
| Resident offers and services | Marketplace workspace → Offers & services | [Desktop](images/resident-services-desktop.jpg) | [Mobile](images/resident-services-mobile.jpg) |
| Resident announcements | Marketplace workspace → Announcements | [Desktop](images/resident-announcements-desktop.jpg) | [Mobile](images/resident-announcements-mobile.jpg) |
| Resident community information | Marketplace workspace → Community | [Desktop](images/resident-community-desktop.jpg) | [Mobile](images/resident-community-mobile.jpg) |
| Notifications and alert preferences | Marketplace toolbar → Notifications | [Desktop](images/notifications-desktop.jpg) | [Mobile](images/notifications-mobile.jpg) |
| Profile photo control | Marketplace toolbar → Profile | [Desktop](images/profile-desktop.jpg) | [Mobile](images/profile-mobile.jpg) |
| Conversation and inbox | Marketplace workspace → Chat | [Desktop](images/chat-desktop.jpg) | [Mobile](images/chat-mobile.jpg) |
| Confirmed pickup and reschedule action | Chat → Appointment | [Desktop](images/appointment-desktop.jpg) | [Mobile](images/appointment-mobile.jpg) |
| Reservation and cash handover form | Chat → Reservation | [Desktop](images/handover-desktop.jpg) | [Mobile](images/handover-mobile.jpg) |
| Handover dispute form | Chat → Reservation → Report a handover problem | [Desktop](images/dispute-form-desktop.jpg) | [Mobile](images/dispute-form-mobile.jpg) |
| Report a missed pickup | Chat → Appointment → Report missed pickup | [Desktop](images/missed-pickup-form-desktop.jpg) | [Mobile](images/missed-pickup-form-mobile.jpg) |
| Transaction outcomes including a missed pickup and dispute | Marketplace workspace → Transactions | [Desktop](images/transactions-desktop.jpg) | [Mobile](images/transactions-mobile.jpg) |
| My posts and listing workflow status | /marketplace/my-posts | [Desktop](images/my-posts-desktop.jpg) | [Mobile](images/my-posts-mobile.jpg) |
| Add post and drag-and-drop uploader | My posts → Add post | [Desktop](images/add-post-desktop.jpg) | [Mobile](images/add-post-mobile.jpg) |
| Edit an existing draft | My posts → Edit | [Desktop](images/edit-post-desktop.jpg) | [Mobile](images/edit-post-mobile.jpg) |

## Administration

| Screen or state | Open in the app | Desktop | Mobile |
| --- | --- | --- | --- |
| Administration home | /admin | [Desktop](images/admin-home-desktop.jpg) | [Mobile](images/admin-home-mobile.jpg) |
| Community directory | /admin?view=community | [Desktop](images/communities-desktop.jpg) | [Mobile](images/communities-mobile.jpg) |
| Add community draft form | Communities → Add community | [Desktop](images/add-community-desktop.jpg) | [Mobile](images/add-community-mobile.jpg) |
| Community details, metrics and invitations | Communities → Community card | [Desktop](images/community-details-desktop.jpg) | [Mobile](images/community-details-mobile.jpg) |
| Listing moderation and rejection form | Community details → Listing review → Inspect listing | [Desktop](images/listing-moderation-desktop.jpg) | [Mobile](images/listing-moderation-mobile.jpg) |
| Community settings and approval policy | Community details → Community settings | [Desktop](images/community-settings-desktop.jpg) | [Mobile](images/community-settings-mobile.jpg) |
| Invitation options | Community details → Invite resident | [Desktop](images/invite-resident-desktop.jpg) | [Mobile](images/invite-resident-mobile.jpg) |
| Share invitation with QR and link masked | Invite resident → Create QR & link | [Desktop](images/share-invitation-desktop.jpg) | [Mobile](images/share-invitation-mobile.jpg) |
| User statistics and approval list | Administration → Users | [Desktop](images/admin-users-desktop.jpg) | [Mobile](images/admin-users-mobile.jpg) |
| Administrator list and add form | Administration → Admin | [Desktop](images/administrators-desktop.jpg) | [Mobile](images/administrators-mobile.jpg) |
| Invited staff activation | /join/[token] → Staff invitation | [Desktop](images/staff-activation-desktop.jpg) | [Mobile](images/staff-activation-mobile.jpg) |
| Providers management | Administration → Providers | [Desktop](images/admin-providers-desktop.jpg) | [Mobile](images/admin-providers-mobile.jpg) |
| Add provider form | Administration → Providers → Add provider | [Desktop](images/admin-providers-form-desktop.jpg) | [Mobile](images/admin-providers-form-mobile.jpg) |
| Services management | Administration → Services | [Desktop](images/admin-services-desktop.jpg) | [Mobile](images/admin-services-mobile.jpg) |
| Add service form | Administration → Services → Add service | [Desktop](images/admin-services-form-desktop.jpg) | [Mobile](images/admin-services-form-mobile.jpg) |
| Announcements management | Administration → Announcements | [Desktop](images/admin-announcements-desktop.jpg) | [Mobile](images/admin-announcements-mobile.jpg) |
| Add announcement form | Administration → Announcements → Add announcement | [Desktop](images/admin-announcements-form-desktop.jpg) | [Mobile](images/admin-announcements-form-mobile.jpg) |
| Dispute review queue | /admin/deals | [Desktop](images/deal-oversight-desktop.jpg) | [Mobile](images/deal-oversight-mobile.jpg) |
| Dispute evidence and decision | Deal oversight → Review case | [Desktop](images/deal-review-desktop.jpg) | [Mobile](images/deal-review-mobile.jpg) |
| Released dispute and recorded outcome | Deal oversight → Released case | [Desktop](images/deal-resolved-desktop.jpg) | [Mobile](images/deal-resolved-mobile.jpg) |

## Synthetic design references

| Screen or state | Open in the app | Desktop | Mobile |
| --- | --- | --- | --- |
| Resident home design | /reference/home | [Desktop](images/reference-home-desktop.jpg) | [Mobile](images/reference-home-mobile.jpg) |
| Marketplace design | /reference/marketplace | [Desktop](images/reference-marketplace-desktop.jpg) | [Mobile](images/reference-marketplace-mobile.jpg) |
| Listing details design | /reference/listing/olive-sofa | [Desktop](images/reference-listing-desktop.jpg) | [Mobile](images/reference-listing-mobile.jpg) |
| Listing composer design | /reference/sell | [Desktop](images/reference-sell-desktop.jpg) | [Mobile](images/reference-sell-mobile.jpg) |
| Moderation queue design | /reference/admin | [Desktop](images/reference-admin-desktop.jpg) | [Mobile](images/reference-admin-mobile.jpg) |

## Refresh the gallery

Start the local PostgreSQL service and run `npm run build`. Install Playwright Chromium or set `PIO_BROWSER` to a compatible executable. Run `node scripts/test-portal.mjs --screen-gallery` from the repository root. It creates and removes a disposable local PostgreSQL database and writes the gallery and images here. The runner rejects database and website hosts outside loopback.
