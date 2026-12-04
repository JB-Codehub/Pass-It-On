# UX-22 — Guidelines
Route: `/community/guidelines`. Actor: Resident. Status: Planned.

## Objective and displayed data
Versioned policies and acceptance..

## Layout and interactions
Resident/public shell, open content sections, clear primary action, mobile single column where appropriate, bottom navigation only for authenticated resident. Follow [design system](../02-design-system/DESIGN_SYSTEM.md). Use explicit keyboard focus, accessible controls, 44px touch targets, reduced motion; no decorative motion that delays action.

## Form references
No editable form; read-only content and navigation.

## Data and state
Use authorized session and community context; remote data TanStack Query, URL for applied filters, local form state via React Hook Form. See [API](../01-architecture/API_DESIGN.md). Do not fabricate data for unimplemented sections.

## Loading and recovery
Initial skeleton, empty state, retryable error, no private data on forbidden/expired session, scope-safe cache clear, preserve safe input on recoverable failures. For destructive actions confirm consequences; server response determines final state.

## Acceptance and behavior tests
AC-UX-22-01 authorized actor can open route and see correct scoped data. AC-UX-22-02 primary action follows linked form and business rule. AC-UX-22-03 direct unauthorized access denied; no sensitive content leaked. AC-UX-22-04 mobile/desktop layout and loading/error states accessible. Cucumber scenarios link acceptance IDs; Playwright captures key states; mark unimplemented flows planned.

## Compatible prior acceptance details
| Page fields or controls | Action and outcome |
| --- | --- |
| Policy · Scope · Effective date · Acknowledgement | **Acknowledge version.** Read platform and local rules and record acceptance of the exact effective version. |

**Edge case and recovery.** A stale version never satisfies a newer requirement; preserve the prior acceptance.

**Notification.** Prompt affected members when a new acknowledgement is required.
