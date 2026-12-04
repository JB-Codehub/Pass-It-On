# UX-41 — Broker Evidence
Route: `/verifier/intake/[id]/permission`. Actor: Broker Verifier. Status: Planned.

## Objective and displayed data
Permission scope, expiry, evidence; no publish..

## Layout and interactions
Staff shell with scoped navigation, heading/action, searchable list or queue, desktop table and mobile row list; action drawer rather than excessive cards. Follow [design system](../02-design-system/DESIGN_SYSTEM.md). Use explicit keyboard focus, accessible controls, 44px touch targets, reduced motion; no decorative motion that delays action.

## Form references
- [BROKER_PERMISSION](../forms/BROKER_PERMISSION_FORM.md)

## Data and state
Use authorized session and community context; remote data TanStack Query, URL for applied filters, local form state via React Hook Form. See [API](../01-architecture/API_DESIGN.md). Do not fabricate data for unimplemented sections.

## Loading and recovery
Initial skeleton, empty state, retryable error, no private data on forbidden/expired session, scope-safe cache clear, preserve safe input on recoverable failures. For destructive actions confirm consequences; server response determines final state.

## Acceptance and behavior tests
AC-UX-41-01 authorized actor can open route and see correct scoped data. AC-UX-41-02 primary action follows linked form and business rule. AC-UX-41-03 direct unauthorized access denied; no sensitive content leaked. AC-UX-41-04 mobile/desktop layout and loading/error states accessible. Cucumber scenarios link acceptance IDs; Playwright captures key states; mark unimplemented flows planned.

## Compatible prior acceptance details
| Page fields or controls | Action and outcome |
| --- | --- |
| Call outcome · Permission scope · Target · Valid until · Evidence | **Record permission.** Log caller, time, broker identity, allowed material and withdrawal conditions; route provider evidence to admin. |

**Edge case and recovery.** No answer or refusal prevents conversion. Revocation or expiry blocks use and triggers removal of affected public material.

**Notification.** Assigned admin gets withdrawal or evidence exception.
