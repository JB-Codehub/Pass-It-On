# UX-01 — Welcome
Route: `/`. Actor: Guest. Status: Implemented.

## Objective and displayed data
Public brand and product introduction. Guests can sign in or read how to use their existing invitation link or QR code. Marketplace data is private.

## Layout and interactions
Resident/public shell, open content sections, clear primary action, mobile single column where appropriate, bottom navigation only for authenticated resident. Follow [design system](../02-design-system/DESIGN_SYSTEM.md). Use explicit keyboard focus, accessible controls, 44px touch targets, reduced motion; no decorative motion that delays action.

## Form references
- [LOGIN](../forms/LOGIN_FORM.md)

## Data and state
The page uses static product copy and illustrative artwork. Invitation links resolve through UX-02 and private marketplace routes enforce their existing access checks.

## Loading and recovery
Initial skeleton, empty state, retryable error, no private data on forbidden/expired session, scope-safe cache clear, preserve safe input on recoverable failures. For destructive actions confirm consequences; server response determines final state.

## Acceptance and behavior tests
AC-UX-01-01 authorized actor can open route and see correct scoped data. AC-UX-01-02 primary action follows linked form and business rule. AC-UX-01-03 direct unauthorized access denied; no sensitive content leaked. AC-UX-01-04 mobile/desktop layout and loading/error states accessible. Cucumber scenarios link acceptance IDs; Playwright captures key states; mark unimplemented flows planned.

## Artwork generation

Built-in image generation prompts, in the order of the neighbourhood illustration and marketplace still life.

Use case stylized-concept. Create a premium 3D clay-rendered isometric miniature diorama for a Dubai neighbourhood circular-economy brand website. Aqua-free warm editorial palette, dark pine green, sage, cream limestone, terra cotta, mustard. One circular stepped limestone island with two contemporary low-rise Dubai apartment buildings behind, miniature residents in foreground handing a cardboard moving box across a shared walkway, potted palms, a moss green sofa and a bicycle. Polished tactile matte clay and architectural model craft, soft golden daylight, strong shapes, friendly sophisticated art direction. Centered, camera elevated three-quarter, simple edges and generous margin all around, square composition, fully visible base. True transparent background isolated silhouette. No typography, no logos, no frames, no watermark.

Use case stylized-concept. Wide 3:2 premium editorial 3D clay render for a local secondhand marketplace website; one large olive green upholstered lounge chair, a terracotta angled floor lamp, stacked used books and cardboard moving box with no markings, styled on a low pale limestone plinth. Beautiful tactile matte surfaces, warm light, muted cream seamless studio with subtle shadows, a little dark pine green, playful uplifting geometry but sophisticated crafted object design. Centered furniture grouping with generous margin. No people, no words, no lettering, no UI, no watermark.
