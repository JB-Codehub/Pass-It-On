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

## Post & Sell autosave and availability

Changes to listing fields and selected media save to a private working draft after a short pause. My posts shows partial drafts, including entries with no category or cover. Continue draft restores the fields and media. Back to my posts flushes pending changes before returning. Posting still requires valid details, an eligible category and a cover image.

Available from and Available until open the same calendar and sit side by side. Choose the first and last dates, then choose each local time. Past dates and elapsed times are disabled. The optional collection deadline remains a separate field. The category search stays open and shows the Add icon only when a nonempty search has no matches. Successful saves and submissions return to My posts and show a short confirmation.
