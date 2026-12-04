# UX-20 — Offers Services
Route: `/offers`. Actor: Approved resident. Status: Starter source; partial/unverified.

## Objective and displayed data
Active service catalogue, name, description, price/quote, provider; enquiry planned..

## Layout and interactions
Resident/public shell, open content sections, clear primary action, mobile single column where appropriate, bottom navigation only for authenticated resident. Follow [design system](../02-design-system/DESIGN_SYSTEM.md). Use explicit keyboard focus, accessible controls, 44px touch targets, reduced motion; no decorative motion that delays action.

## Form references
- [SERVICE_ENQUIRY](../forms/SERVICE_ENQUIRY_FORM.md)

## Data and state
Use authorized session and community context; remote data TanStack Query, URL for applied filters, local form state via React Hook Form. See [API](../01-architecture/API_DESIGN.md). Do not fabricate data for unimplemented sections.

## Loading and recovery
Initial skeleton, empty state, retryable error, no private data on forbidden/expired session, scope-safe cache clear, preserve safe input on recoverable failures. For destructive actions confirm consequences; server response determines final state.

## Acceptance and behavior tests
AC-UX-20-01 authorized actor can open route and see correct scoped data. AC-UX-20-02 primary action follows linked form and business rule. AC-UX-20-03 direct unauthorized access denied; no sensitive content leaked. AC-UX-20-04 mobile/desktop layout and loading/error states accessible. Cucumber scenarios link acceptance IDs; Playwright captures key states; mark unimplemented flows planned.
