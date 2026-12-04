# UX-29 — Broker Intake
Route: `/admin/inbound`. Actor: Community Admin. Status: Planned.

## Objective and displayed data
Authorized submissions and assignments, no scraping..

## Layout and interactions
Staff shell with scoped navigation, heading/action, searchable list or queue, desktop table and mobile row list; action drawer rather than excessive cards. Follow [design system](../02-design-system/DESIGN_SYSTEM.md). Use explicit keyboard focus, accessible controls, 44px touch targets, reduced motion; no decorative motion that delays action.

## Form references
- [BROKER_INTAKE](../forms/BROKER_INTAKE_FORM.md)
- [BROKER_PERMISSION](../forms/BROKER_PERMISSION_FORM.md)

## Data and state
Use authorized session and community context; remote data TanStack Query, URL for applied filters, local form state via React Hook Form. See [API](../01-architecture/API_DESIGN.md). Do not fabricate data for unimplemented sections.

## Loading and recovery
Initial skeleton, empty state, retryable error, no private data on forbidden/expired session, scope-safe cache clear, preserve safe input on recoverable failures. For destructive actions confirm consequences; server response determines final state.

## Acceptance and behavior tests
AC-UX-29-01 authorized actor can open route and see correct scoped data. AC-UX-29-02 primary action follows linked form and business rule. AC-UX-29-03 direct unauthorized access denied; no sensitive content leaked. AC-UX-29-04 mobile/desktop layout and loading/error states accessible. Cucumber scenarios link acceptance IDs; Playwright captures key states; mark unimplemented flows planned.

## Compatible prior acceptance details
| Page fields or controls | Action and outcome |
| --- | --- |
| Source · Community · Verifier · Permission · Queue | **Assign intake.** Manage source assignments and triage manually captured messages, duplicate reports and withdrawn consent. |

**Edge case and recovery.** Do not expose other groups or private contact info. Retry conversion returns the existing draft.

**Notification.** Notify newly assigned verifier or admin reviewer.
