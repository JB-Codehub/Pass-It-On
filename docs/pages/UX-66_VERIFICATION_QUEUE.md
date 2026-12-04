# UX-66 — Verification Queue
Route: `/admin/verifications`. Actor: Community Admin. Status: Starter source; partial/unverified.

## Objective and displayed data
Assigned, consented, submitted, approved/rejected queue; findings preview.

## Layout and interactions
Staff shell with scoped navigation, heading/action, searchable list or queue, desktop table and mobile row list; action drawer rather than excessive cards. Follow [design system](../02-design-system/DESIGN_SYSTEM.md). Use explicit keyboard focus, accessible controls, 44px touch targets, reduced motion; no decorative motion that delays action.

## Form references
- [ASSIGN_VERIFICATION](../forms/ASSIGN_VERIFICATION_FORM.md)
- [VERIFICATION_APPROVAL](../forms/VERIFICATION_APPROVAL_FORM.md)

## Data and state
Use authorized session and community context; remote data TanStack Query, URL for applied filters, local form state via React Hook Form. See [API](../01-architecture/API_DESIGN.md). Do not fabricate data for unimplemented sections.

## Loading and recovery
Initial skeleton, empty state, retryable error, no private data on forbidden/expired session, scope-safe cache clear, preserve safe input on recoverable failures. For destructive actions confirm consequences; server response determines final state.

## Acceptance and behavior tests
AC-UX-66-01 authorized actor can open route and see correct scoped data. AC-UX-66-02 primary action follows linked form and business rule. AC-UX-66-03 direct unauthorized access denied; no sensitive content leaked. AC-UX-66-04 mobile/desktop layout and loading/error states accessible. Cucumber scenarios link acceptance IDs; Playwright captures key states; mark unimplemented flows planned.
