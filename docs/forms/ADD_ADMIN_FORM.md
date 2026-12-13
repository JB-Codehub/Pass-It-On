# FRM-008 — Add Admin
Roles: Super Admin and Community Admin. Read [form design](../02-design-system/FORM_DESIGN.md), [rules](../00-project/BUSINESS_RULES.md), [state](../01-architecture/STATE_MANAGEMENT.md).

## Field contract
| Field | Control / requirement |
|---|---|
| `name` | text required for new identity |
| `phone` | tel required |
| `role` | Super Admin can choose either role. Community Admin can choose Community Admin only. |
| `communityId` | Select an authorized active community for a Community Admin invitation. |
| `photo` | Optional JPEG, PNG or WebP profile photo for a new identity. Existing accounts keep their profile photo. |

## Workflow and data rules
Reuse existing identity or issue one-time staff activation link; no password on behalf of another user; list role grant.

Open the form from the directory header. Confirm before discarding changes. After the server commits, show the administrator’s name and any newly issued activation link.
Server derives actor/scope; system IDs, timestamps, audit and status transitions are not arbitrary editable inputs. Client validates required fields and conditional visibility; backend repeats validation and authorization. Use exact decimal strings for money and UTC instants. Hidden conditional values cleared.

## UI layout
Open vertical sections with headings, no nested cards. Desktop max form width 720px unless table/action drawer; mobile single column, sticky primary action when helpful, 44px touch targets. Use labels and inline field errors. Display read-only data distinctly. Confirm destructive operations.

## State, actions and failure
React Hook Form owns values; TanStack Query handles remote options and mutations; Redux only community UI scope. Disable submit while pending; show success only after server commit; preserve safe values on network/validation failure; handle 401/403/409 with recovery and no false success.

## Acceptance and test requirements
AC-FRM-008-01 valid input/action completes expected workflow and list refreshes. AC-FRM-008-02 missing/invalid/conditional fields are rejected without partial write. AC-FRM-008-03 unauthorized direct API and cross-community scope denied. AC-FRM-008-04 stale version/duplicate request safely handled where relevant. Unit validation and state rules, component conditional rendering and focus, integration DB state, Cucumber + Playwright happy/negative path and responsive screenshots. Explicitly mark unimplemented scenarios planned.
