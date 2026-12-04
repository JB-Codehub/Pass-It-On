# FRM-047 — Broker Intake
Status: Planned. Role: Broker Verifier. Read [form design](../02-design-system/FORM_DESIGN.md), [rules](../00-project/BUSINESS_RULES.md), [state](../01-architecture/STATE_MANAGEMENT.md).

## Field contract
| Field | Control / requirement |
|---|---|
| `source alias` | required |
| `broker` | required |
| `received time` | required |
| `reference` | required |
| `text/photos` | private |

## Workflow and data rules
Manual only; dedup source reference; assignment scope.
Server derives actor/scope; system IDs, timestamps, audit and status transitions are not arbitrary editable inputs. Client validates required fields and conditional visibility; backend repeats validation and authorization. Use exact decimal strings for money and UTC instants. Hidden conditional values cleared.

## UI layout
Open vertical sections with headings, no nested cards. Desktop max form width 720px unless table/action drawer; mobile single column, sticky primary action when helpful, 44px touch targets. Use labels and inline field errors. Display read-only data distinctly. Confirm destructive operations.

## State, actions and failure
React Hook Form owns values; TanStack Query handles remote options and mutations; Redux only community UI scope. Disable submit while pending; show success only after server commit; preserve safe values on network/validation failure; handle 401/403/409 with recovery and no false success.

## Acceptance and test requirements
AC-FRM-047-01 valid input/action completes expected workflow and list refreshes. AC-FRM-047-02 missing/invalid/conditional fields are rejected without partial write. AC-FRM-047-03 unauthorized direct API and cross-community scope denied. AC-FRM-047-04 stale version/duplicate request safely handled where relevant. Unit validation and state rules, component conditional rendering and focus, integration DB state, Cucumber + Playwright happy/negative path and responsive screenshots. Explicitly mark unimplemented scenarios planned.
