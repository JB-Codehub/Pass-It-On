# UX-09 — Listing Details
Route: `/listing/[id]`. Actor: Approved resident. Status: Starter source; partial/unverified.

## Objective and displayed data
Gallery, title, description, price, condition, category, seller alias, badge summary, collection deadline. Planned chat/deal actions disabled or absent until implemented..

## Layout and interactions
Desktop gallery left, details/actions right; mobile swipe gallery, price prominent and sticky action bar. Badge opens inspection summary. Do not show private data. Follow [design system](../02-design-system/DESIGN_SYSTEM.md). Use explicit keyboard focus, accessible controls, 44px touch targets, reduced motion; no decorative motion that delays action.

## Form references
- [MESSAGE](../forms/MESSAGE_FORM.md)
- [MAKE_OFFER](../forms/MAKE_OFFER_FORM.md)
- [APPOINTMENT](../forms/APPOINTMENT_FORM.md)
- [RESERVATION](../forms/RESERVATION_FORM.md)
- [REPORT](../forms/REPORT_FORM.md)

## Data and state
Use authorized session and community context; remote data TanStack Query, URL for applied filters, local form state via React Hook Form. See [API](../01-architecture/API_DESIGN.md). Do not fabricate data for unimplemented sections.

## Loading and recovery
Initial skeleton, empty state, retryable error, no private data on forbidden/expired session, scope-safe cache clear, preserve safe input on recoverable failures. For destructive actions confirm consequences; server response determines final state.

## Acceptance and behavior tests
AC-UX-09-01 authorized actor can open route and see correct scoped data. AC-UX-09-02 primary action follows linked form and business rule. AC-UX-09-03 direct unauthorized access denied; no sensitive content leaked. AC-UX-09-04 mobile/desktop layout and loading/error states accessible. Cucumber scenarios link acceptance IDs; Playwright captures key states; mark unimplemented flows planned.
