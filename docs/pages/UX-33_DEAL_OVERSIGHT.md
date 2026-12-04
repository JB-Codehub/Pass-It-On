# UX-33 — Deal Oversight
Route: `/admin/deals`. Actor: Community Admin. Status: Planned.

## Objective and displayed data
Scoped deal summary, no impersonation or arbitrary chat browsing..

## Layout and interactions
Staff shell with scoped navigation, heading/action, searchable list or queue, desktop table and mobile row list; action drawer rather than excessive cards. Follow [design system](../02-design-system/DESIGN_SYSTEM.md). Use explicit keyboard focus, accessible controls, 44px touch targets, reduced motion; no decorative motion that delays action.

## Form references
- [REPORT_FILTER](../forms/REPORT_FILTER_FORM.md)

## Data and state
Use authorized session and community context; remote data TanStack Query, URL for applied filters, local form state via React Hook Form. See [API](../01-architecture/API_DESIGN.md). Do not fabricate data for unimplemented sections.

## Loading and recovery
Initial skeleton, empty state, retryable error, no private data on forbidden/expired session, scope-safe cache clear, preserve safe input on recoverable failures. For destructive actions confirm consequences; server response determines final state.

## Acceptance and behavior tests
AC-UX-33-01 authorized actor can open route and see correct scoped data. AC-UX-33-02 primary action follows linked form and business rule. AC-UX-33-03 direct unauthorized access denied; no sensitive content leaked. AC-UX-33-04 mobile/desktop layout and loading/error states accessible. Cucumber scenarios link acceptance IDs; Playwright captures key states; mark unimplemented flows planned.

## Compatible prior acceptance details
| Page fields or controls | Action and outcome |
| --- | --- |
| Deal · Outcome · Agreed amount · Handover claims | **Review dispute.** Inspect authorized case context (including immutable chat evidence), document investigation, execute audited Dispute Force-Release (`DISPUTED -> CANCELLED`) to unlock stranded inventory, or escalate. |

**Edge case and recovery.** Admin cannot impersonate a participant or fabricate financial confirmation. Automated expiry leaves disputed holds intact until explicit audited resolution.

**Notification.** Parties receive safe case outcome; platform on escalation.
