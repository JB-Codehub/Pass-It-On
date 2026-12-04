# FRM-018 — Create Listing
Status: Starter source exists; unverified; target may exceed code. Role: Resident. Read [form design](../02-design-system/FORM_DESIGN.md), [rules](../00-project/BUSINESS_RULES.md), [state](../01-architecture/STATE_MANAGEMENT.md).

## Field contract
| Field | Control / requirement |
|---|---|
| `photos` | camera/gallery 1–8 for submission |
| `title` | text required |
| `categoryId` | searchable selector required |
| `condition` | select required |
| `description` | textarea required |
| `priceType` | FIXED/NEGOTIABLE/FREE |
| `priceAmount` | positive AED conditional |
| `collectBy` | optional date-time |

## Workflow and data rules
Save draft then submit to review. Quantity 1 auto. No furniture/electronics attributes, brands, dimensions, special forms; description carries details. Pending category draft permitted, not publish.
Server derives actor/scope; system IDs, timestamps, audit and status transitions are not arbitrary editable inputs. Client validates required fields and conditional visibility; backend repeats validation and authorization. Use exact decimal strings for money and UTC instants. Hidden conditional values cleared.

## UI layout
Open vertical sections with headings, no nested cards. Desktop max form width 720px unless table/action drawer; mobile single column, sticky primary action when helpful, 44px touch targets. Use labels and inline field errors. Display read-only data distinctly. Confirm destructive operations.

## State, actions and failure
React Hook Form owns values; TanStack Query handles remote options and mutations; Redux only community UI scope. Disable submit while pending; show success only after server commit; preserve safe values on network/validation failure; handle 401/403/409 with recovery and no false success.

## Acceptance and test requirements
AC-FRM-018-01 valid input/action completes expected workflow and list refreshes. AC-FRM-018-02 missing/invalid/conditional fields are rejected without partial write. AC-FRM-018-03 unauthorized direct API and cross-community scope denied. AC-FRM-018-04 stale version/duplicate request safely handled where relevant. Unit validation and state rules, component conditional rendering and focus, integration DB state, Cucumber + Playwright happy/negative path and responsive screenshots. Explicitly mark unimplemented scenarios planned.
