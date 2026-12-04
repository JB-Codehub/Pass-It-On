# UX-16 — Transactions
Route: `/activity?tab=transactions`. Actor: Participant. Status: Planned.

## Objective and displayed data
Timeline, frozen terms, independent confirmation and dispute..

## Layout and interactions
Resident/public shell, open content sections, clear primary action, mobile single column where appropriate, bottom navigation only for authenticated resident. Follow [design system](../02-design-system/DESIGN_SYSTEM.md). Use explicit keyboard focus, accessible controls, 44px touch targets, reduced motion; no decorative motion that delays action.

## Form references
- [RESERVATION](../forms/RESERVATION_FORM.md)
- [HANDOVER_CONFIRMATION](../forms/HANDOVER_CONFIRMATION_FORM.md)
- [DISPUTE](../forms/DISPUTE_FORM.md)

## Data and state
Use authorized session and community context; remote data TanStack Query, URL for applied filters, local form state via React Hook Form. See [API](../01-architecture/API_DESIGN.md). Do not fabricate data for unimplemented sections.

## Loading and recovery
Initial skeleton, empty state, retryable error, no private data on forbidden/expired session, scope-safe cache clear, preserve safe input on recoverable failures. For destructive actions confirm consequences; server response determines final state.

## Acceptance and behavior tests
AC-UX-16-01 authorized actor can open route and see correct scoped data. AC-UX-16-02 primary action follows linked form and business rule. AC-UX-16-03 direct unauthorized access denied; no sensitive content leaked. AC-UX-16-04 mobile/desktop layout and loading/error states accessible. Cucumber scenarios link acceptance IDs; Playwright captures key states; mark unimplemented flows planned.

## Compatible prior acceptance details
| Page fields or controls | Action and outcome |
| --- | --- |
| Listing · Agreement · Hold · Cash and handover · Outcome | **Review my confirmation.** Propose and accept one hold, inspect expiry, confirm own handover and cash, or raise dispute. Free items require dual handover only. |

**Edge case and recovery.** One confirmation cannot complete a sale; mismatched amounts, no-show, external sale and no reply have distinct outcomes. A claim prevents automatic release.

**Notification.** Notify counterparty on transition; escalate unresolved cases.
