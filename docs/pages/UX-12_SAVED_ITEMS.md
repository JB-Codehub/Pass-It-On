# UX-12 — Saved Items
Route: `/saved`. Actor: Resident. Status: Planned.

## Objective and displayed data
Saved item grid with unavailable states, remove action..

## Layout and interactions
Resident/public shell, open content sections, clear primary action, mobile single column where appropriate, bottom navigation only for authenticated resident. Follow [design system](../02-design-system/DESIGN_SYSTEM.md). Use explicit keyboard focus, accessible controls, 44px touch targets, reduced motion; no decorative motion that delays action.

## Form references
No editable form; read-only content and navigation.

## Data and state
Use authorized session and community context; remote data TanStack Query, URL for applied filters, local form state via React Hook Form. See [API](../01-architecture/API_DESIGN.md). Do not fabricate data for unimplemented sections.

## Loading and recovery
Initial skeleton, empty state, retryable error, no private data on forbidden/expired session, scope-safe cache clear, preserve safe input on recoverable failures. For destructive actions confirm consequences; server response determines final state.

## Acceptance and behavior tests
AC-UX-12-01 authorized actor can open route and see correct scoped data. AC-UX-12-02 primary action follows linked form and business rule. AC-UX-12-03 direct unauthorized access denied; no sensitive content leaked. AC-UX-12-04 mobile/desktop layout and loading/error states accessible. Cucumber scenarios link acceptance IDs; Playwright captures key states; mark unimplemented flows planned.

## Compatible prior acceptance details
| Page fields or controls | Action and outcome |
| --- | --- |
| Collection · Availability | **Open saved item.** Save or remove a favorite; show unavailable status without exposing withdrawn private content. |

**Edge case and recovery.** Repeat save is idempotent; revoked community access removes the item from results.

**Notification.** None.
