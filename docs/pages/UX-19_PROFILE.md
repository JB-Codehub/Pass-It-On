# UX-19 — Profile
Route: `/profile`. Actors: authenticated residents and staff.

## Objective and displayed data
The header photo links to the account profile. The current slice covers name, read-only phone, profile photo upload/removal and password changes. Availability, membership exit and privacy preferences remain separate work.

## Layout and interactions
Resident/public shell, open content sections, clear primary action, mobile single column where appropriate, bottom navigation only for authenticated resident. Follow [design system](../02-design-system/DESIGN_SYSTEM.md). Use explicit keyboard focus, accessible controls, 44px touch targets, reduced motion; no decorative motion that delays action.

## Form references
- [PROFILE](../forms/PROFILE_FORM.md)
- [PRIVACY](../forms/PRIVACY_FORM.md)
- [AVAILABILITY](../forms/AVAILABILITY_FORM.md)

## Data and state
Use authorized session and community context; remote data TanStack Query, URL for applied filters, local form state via React Hook Form. See [API](../01-architecture/API_DESIGN.md). Do not fabricate data for unimplemented sections.

## Loading and recovery
Initial skeleton, empty state, retryable error, no private data on forbidden/expired session, scope-safe cache clear, preserve safe input on recoverable failures. For destructive actions confirm consequences; server response determines final state.

## Acceptance and behavior tests
AC-UX-19-01 authorized actor can open route and see correct scoped data. AC-UX-19-02 primary action follows linked form and business rule. AC-UX-19-03 direct unauthorized access denied; no sensitive content leaked. AC-UX-19-04 mobile/desktop layout and loading/error states accessible. Cucumber scenarios link acceptance IDs; Playwright captures key states; mark unimplemented flows planned.

## Compatible prior acceptance details
| Page fields or controls | Action and outcome |
| --- | --- |
| Contact · Community · Chat hours · Quiet mode · Time zone | Future preferences include chat hours, community exit and deletion requests. Contact replacement requires a verified recovery policy. |

**Edge case and recovery.** Collection slots stay independent. Leaving a community or deleting an account requires closing/withdrawing open listings and checks against unresolved active deals; retain mandatory deal/audit history. Clear reveal and private state on navigation/logout. Validate overlapping or overnight schedules.

**Notification.** Confirm security-sensitive changes via approved channel.
