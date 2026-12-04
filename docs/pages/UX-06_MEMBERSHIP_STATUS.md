# UX-06 — Membership Status
Route: `/pending`. Actor: Pending resident. Status: Planned.

## Objective and displayed data
Display pending/rejected/suspended and recovery; no private access; target dedicated page..

## Layout and interactions
Resident/public shell, open content sections, clear primary action, mobile single column where appropriate, bottom navigation only for authenticated resident. Follow [design system](../02-design-system/DESIGN_SYSTEM.md). Use explicit keyboard focus, accessible controls, 44px touch targets, reduced motion; no decorative motion that delays action.

## Form references
No editable form; read-only content and navigation.

## Data and state
Use authorized session and community context; remote data TanStack Query, URL for applied filters, local form state via React Hook Form. See [API](../01-architecture/API_DESIGN.md). Do not fabricate data for unimplemented sections.

## Loading and recovery
Initial skeleton, empty state, retryable error, no private data on forbidden/expired session, scope-safe cache clear, preserve safe input on recoverable failures. For destructive actions confirm consequences; server response determines final state.

## Acceptance and behavior tests
AC-UX-06-01 authorized actor can open route and see correct scoped data. AC-UX-06-02 primary action follows linked form and business rule. AC-UX-06-03 direct unauthorized access denied; no sensitive content leaked. AC-UX-06-04 mobile/desktop layout and loading/error states accessible. Cucumber scenarios link acceptance IDs; Playwright captures key states; mark unimplemented flows planned.
