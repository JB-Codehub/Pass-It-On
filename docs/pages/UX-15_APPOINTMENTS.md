# UX-15 — Appointments
Route: `/activity?tab=appointments`. Actor: Participant. Status: Planned.

## Objective and displayed data
Agenda/list of requested, confirmed, past slots; actions and conflict recovery..

## Layout and interactions
Resident/public shell, open content sections, clear primary action, mobile single column where appropriate, bottom navigation only for authenticated resident. Follow [design system](../02-design-system/DESIGN_SYSTEM.md). Use explicit keyboard focus, accessible controls, 44px touch targets, reduced motion; no decorative motion that delays action.

## Form references
- [APPOINTMENT](../forms/APPOINTMENT_FORM.md)
- [APPOINTMENT_RESPONSE](../forms/APPOINTMENT_RESPONSE_FORM.md)

## Data and state
Use authorized session and community context; remote data TanStack Query, URL for applied filters, local form state via React Hook Form. See [API](../01-architecture/API_DESIGN.md). Do not fabricate data for unimplemented sections.

## Loading and recovery
Initial skeleton, empty state, retryable error, no private data on forbidden/expired session, scope-safe cache clear, preserve safe input on recoverable failures. For destructive actions confirm consequences; server response determines final state.

## Acceptance and behavior tests
AC-UX-15-01 authorized actor can open route and see correct scoped data. AC-UX-15-02 primary action follows linked form and business rule. AC-UX-15-03 direct unauthorized access denied; no sensitive content leaked. AC-UX-15-04 mobile/desktop layout and loading/error states accessible. Cucumber scenarios link acceptance IDs; Playwright captures key states; mark unimplemented flows planned.

## Compatible prior acceptance details
| Page fields or controls | Action and outcome |
| --- | --- |
| Type · Start and end · Participants · Instructions · Status | **Request appointment.** Propose, confirm, mutually reschedule, cancel, complete or record no-show. Chat appointments are P1. |

**Edge case and recovery.** Overlapping accepted slots fail atomically. Inspection never reserves; if another buyer reserves the listing, open pending inspections for that listing are automatically cancelled and buyers notified. Retain old slot until rescheduling succeeds.

**Notification.** Counterparty and relevant reminder recipients.
