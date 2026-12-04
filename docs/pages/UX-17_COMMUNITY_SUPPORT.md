# UX-17 — Community Support
Route: `/inbox/support`. Actor: Resident. Status: Planned.

## Objective and displayed data
Persistent scoped support; related resource, attachments, status..

## Layout and interactions
Resident/public shell, open content sections, clear primary action, mobile single column where appropriate, bottom navigation only for authenticated resident. Follow [design system](../02-design-system/DESIGN_SYSTEM.md). Use explicit keyboard focus, accessible controls, 44px touch targets, reduced motion; no decorative motion that delays action.

## Form references
- [SUPPORT_REQUEST](../forms/SUPPORT_REQUEST_FORM.md)

## Data and state
Use authorized session and community context; remote data TanStack Query, URL for applied filters, local form state via React Hook Form. See [API](../01-architecture/API_DESIGN.md). Do not fabricate data for unimplemented sections.

## Loading and recovery
Initial skeleton, empty state, retryable error, no private data on forbidden/expired session, scope-safe cache clear, preserve safe input on recoverable failures. For destructive actions confirm consequences; server response determines final state.

## Acceptance and behavior tests
AC-UX-17-01 authorized actor can open route and see correct scoped data. AC-UX-17-02 primary action follows linked form and business rule. AC-UX-17-03 direct unauthorized access denied; no sensitive content leaked. AC-UX-17-04 mobile/desktop layout and loading/error states accessible. Cucumber scenarios link acceptance IDs; Playwright captures key states; mark unimplemented flows planned.

## Compatible prior acceptance details
| Page fields or controls | Action and outcome |
| --- | --- |
| Topic · Linked item or deal · Message · Case status | **Send to support.** Open case within persistent support thread; attach authorized evidence, track, resolve or reopen. |

**Edge case and recovery.** Closing a case keeps the thread. Internal staff notes must never enter resident history or notifications.

**Notification.** Assigned staff and requester on public state changes.
