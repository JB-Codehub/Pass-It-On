# FRM-002 — Login
Status: Starter source exists; unverified; target may exceed code. Role: Identity. Read [form design](../02-design-system/FORM_DESIGN.md), [rules](../00-project/BUSINESS_RULES.md), [state](../01-architecture/STATE_MANAGEMENT.md).

## Field contract
| Field | Control / requirement |
|---|---|
| `phone` | tel required |
| `password` | password required |
| `passkey sign-in` | separate action using phone and browser WebAuthn |

## Workflow and data rules
On success issue session and route by authorized membership/role; generic failure; throttle.
Server derives actor/scope; system IDs, timestamps, audit and status transitions are not arbitrary editable inputs. Client validates required fields and conditional visibility; backend repeats validation and authorization. Use exact decimal strings for money and UTC instants. Hidden conditional values cleared.

## UI layout
Open vertical sections with headings, no nested cards. Desktop max form width 720px unless table/action drawer; mobile single column, sticky primary action when helpful, 44px touch targets. Use labels and inline field errors. Display read-only data distinctly. Confirm destructive operations.

The courtyard photograph keeps its original 16:9 framing on desktop and mobile. The Pass It On mark sits over the original symbol on the handover box. The sign-in form follows the photograph on narrow screens.

## State, actions and failure

Invalid credentials display an inline error with a correction. Temporary rate limits display a warning. Sign-in retains both field values and the submit button position when a request fails. Feedback remains visible during retries. Successful sign-in transitions to the authorized workspace.
React Hook Form owns values; TanStack Query handles remote options and mutations; Redux only community UI scope. Disable submit while pending; show success only after server commit; preserve safe values on network/validation failure; handle 401/403/409 with recovery and no false success.

## Acceptance and test requirements
AC-FRM-002-01 valid input/action completes expected workflow and list refreshes. AC-FRM-002-02 missing/invalid/conditional fields are rejected without partial write. AC-FRM-002-03 unauthorized direct API and cross-community scope denied. AC-FRM-002-04 stale version/duplicate request safely handled where relevant. Unit validation and state rules, component conditional rendering and focus, integration DB state, Cucumber + Playwright happy/negative path and responsive screenshots. Explicitly mark unimplemented scenarios planned.
