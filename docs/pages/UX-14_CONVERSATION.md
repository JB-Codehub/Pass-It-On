# UX-14 — Conversation
Route: `/inbox/[id]`. Actor: Participant. Status: Planned.

## Objective and displayed data
Participant chat; structured offers, scheduling and reservation; privacy..

## Layout and interactions
Resident/public shell, open content sections, clear primary action, mobile single column where appropriate, bottom navigation only for authenticated resident. Follow [design system](../02-design-system/DESIGN_SYSTEM.md). Use explicit keyboard focus, accessible controls, 44px touch targets, reduced motion; no decorative motion that delays action.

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
AC-UX-14-01 authorized actor can open route and see correct scoped data. AC-UX-14-02 primary action follows linked form and business rule. AC-UX-14-03 direct unauthorized access denied; no sensitive content leaked. AC-UX-14-04 mobile/desktop layout and loading/error states accessible. Cucumber scenarios link acceptance IDs; Playwright captures key states; mark unimplemented flows planned.

## Compatible prior acceptance details
| Page fields or controls | Action and outcome |
| --- | --- |
| Listing · Proposal · Expires · Actions | **Send offer.** Exchange messages, attachments and immutable offer cards. Counter creates a linked proposal (max 1 active pending offer/proposal per thread). Offer/reserve actions disabled on `FREE` listings. |

**Edge case and recovery.** Reject expired or superseded cards, duplicate sends, message edits/deletions while an active deal or report exists, and unauthorized room access. Block/report available (staff support threads cannot be blocked). Never show phone/call icons. Outside hours allow questions with quiet alerts.

**Notification.** Notify the other participant after commit.
