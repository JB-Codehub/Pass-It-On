# UX-30 — Provider Post
Route: `/admin/listings/new`. Actor: Community Admin. Status: Planned.

## Objective and displayed data
Draft provider post; authorized material and preview..

## Layout and interactions
Staff shell with scoped navigation, heading/action, searchable list or queue, desktop table and mobile row list; action drawer rather than excessive cards. Follow [design system](../02-design-system/DESIGN_SYSTEM.md). Use explicit keyboard focus, accessible controls, 44px touch targets, reduced motion; no decorative motion that delays action.

## Form references
- [PROVIDER_POST](../forms/PROVIDER_POST_FORM.md)

## Data and state
Use authorized session and community context; remote data TanStack Query, URL for applied filters, local form state via React Hook Form. See [API](../01-architecture/API_DESIGN.md). Do not fabricate data for unimplemented sections.

## Loading and recovery
Initial skeleton, empty state, retryable error, no private data on forbidden/expired session, scope-safe cache clear, preserve safe input on recoverable failures. For destructive actions confirm consequences; server response determines final state.

## Acceptance and behavior tests
AC-UX-30-01 authorized actor can open route and see correct scoped data. AC-UX-30-02 primary action follows linked form and business rule. AC-UX-30-03 direct unauthorized access denied; no sensitive content leaked. AC-UX-30-04 mobile/desktop layout and loading/error states accessible. Cucumber scenarios link acceptance IDs; Playwright captures key states; mark unimplemented flows planned.

## Compatible prior acceptance details
| Page fields or controls | Action and outcome |
| --- | --- |
| Type · Provider · Public copy · Price and validity · Evidence · Handler | **Preview post.** Prepare authorized post, compare source with public preview, save draft and submit for human review. |

**Edge case and recovery.** Original message or proof never auto-copies into public media. Missing expiry, handler, clearance or authorized assets blocks release.

**Notification.** Queue draft; notify author after review.
