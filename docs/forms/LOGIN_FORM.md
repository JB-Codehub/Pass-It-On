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

The edited courtyard artwork fills the height of the desktop panel. A shorter crop on mobile keeps the handover in view and brings the form closer to the top. The submit button sits directly after the password field, with a reserved area below for retry feedback.

The optimized artwork is `public/assets/banners/signin-courtyard.webp` (1672 × 941). Built-in ImageGen removed the background bins from the original scene and reduced the logo to a small matte print on the cardboard.

> Make ONE small localized correction to the first reference photograph. Do not recompose this photo and do not change the bin-free courtyard, people, hands, cardboard box, objects, daylight, or framing. Remove the current oversized logo from the box and reconstruct the natural bare kraft cardboard behind it, especially above the fingers. Print the smaller authentic Pass It On mark from reference 2 on the clear upper-middle area of the front plane only. Target center about x 39%, y 66.8% of the whole frame, and target printed width about 2.45% of the whole frame (approximately 40 px on a 1672 px image, less than a quarter of the front face of the box). Keep visible bare cardboard margin above the fingers, below the logo and on both sides. The graphic should look like direct matte ink printing, following the subtle lighting and texture of the cardboard, with transparent perimeter so the brown cardboard shows. No added white sticker, disc, panel, border, emboss or floating graphic. Preserve the official dark green, light green and orange graphic. Keep all hands and fingers exactly as in source and entirely unobstructed. The final output is the entire wide scene, not a crop.

## State, actions and failure

Invalid credentials display an inline error with a correction. Temporary rate limits display a warning. Sign-in retains both field values and the submit button position when a request fails. Feedback remains visible during retries. Successful sign-in transitions to the authorized workspace.
React Hook Form owns values; TanStack Query handles remote options and mutations; Redux only community UI scope. Disable submit while pending; show success only after server commit; preserve safe values on network/validation failure; handle 401/403/409 with recovery and no false success.

## Acceptance and test requirements
AC-FRM-002-01 valid input/action completes expected workflow and list refreshes. AC-FRM-002-02 missing/invalid/conditional fields are rejected without partial write. AC-FRM-002-03 unauthorized direct API and cross-community scope denied. AC-FRM-002-04 stale version/duplicate request safely handled where relevant. Unit validation and state rules, component conditional rendering and focus, integration DB state, Cucumber + Playwright happy/negative path and responsive screenshots. Explicitly mark unimplemented scenarios planned.
