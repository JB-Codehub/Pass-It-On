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

The public header links to sections using URL fragments. Sign in preserves a recognized welcome fragment for the back link and for approved residents after successful sign-in. Staff and pending residents follow their existing workspace and approval routes. Unknown fragments and external return URLs fall back to the standard sign-in flow.

## Loading and recovery
Initial skeleton, empty state, retryable error, no private data on forbidden/expired session, scope-safe cache clear, preserve safe input on recoverable failures. For destructive actions confirm consequences; server response determines final state.

## Acceptance and behavior tests
AC-UX-01-01 authorized actor can open route and see correct scoped data. AC-UX-01-02 primary action follows linked form and business rule. AC-UX-01-03 direct unauthorized access denied; no sensitive content leaked. AC-UX-01-04 mobile/desktop layout and loading/error states accessible. Cucumber scenarios link acceptance IDs; Playwright captures key states; mark unimplemented flows planned.

## Cinematic photography

The current welcome uses two original photographs generated with ImageGen and optimized as WebP. The hero uses `public/assets/welcome/courtyard-chair-handover.webp` (1120 × 1400). The second-life story uses `public/assets/welcome/armchair-second-home.webp` (1440 × 810).

> Use case photorealistic-natural. Original premium editorial photograph for a UAE neighbourhood reuse marketplace website hero, portrait-friendly 4:5 crop. Two adult Dubai neighbours exchange a handsome oak side chair in the shaded courtyard of a low-rise contemporary residential building, one smiling naturally, both hands visibly supporting the chair. A palm, beige limestone, subtle sage foliage, pale ivory architecture, late-afternoon sun. Camera at standing eye level, authentic people, tactile wood, warm colour grading and ample breathing room. Keep the people and chair at centre so the action survives mobile crop. Genuine photographic realism. No graphics, brand marks, words, watermarks, or 3D art.

> Use case photorealistic-natural. Wide editorial still for UAE residential marketplace, warm quiet visual storytelling: close-up of two neighbours carrying a well-used olive green upholstered armchair between their hands through a shaded limestone apartment courtyard, faces optional at edge, at golden hour. Photographic detail of linen, wood grain, limestone and real palms mounting the frame. Main action centred for responsive crops, landscaped low-rise Dubai residence, tonal ivory and muted sage. No logos, text, overlays, stock-photo posing or 3D illustration.

## HD artwork for the brand story

Built-in ImageGen produced `public/assets/welcome/preloved-dubai-interior.webp` at 1672 × 941. A gentle photo zoom uses pointer hover on supported devices and obeys reduced-motion preferences.

> Generate original high-definition panoramic 16:9 editorial interior photograph for the Pass It On UAE neighbourhood marketplace landing page. A beautiful pre-loved oak lounge chair with warm olive fabric and a small inviting stack of hardback books set in a real light limestone Dubai apartment living space, linen curtains, subtle palm shadows, warm sand and olive palette. Wide natural interior photograph, architectural photography quality, sharp local detail, textures, avoid lens blur on chair, asymmetrical balanced composition, foreground chair within central area for responsive crop. No people, text, signage, bins, trash, watermarks or logos.

## HD artwork for the closing handover

Built-in ImageGen produced `public/assets/welcome/neighbourhood-handover.webp` at 1672 × 941. The approved brand mark was supplied as a reference for the sticker. The artwork also appears on sign-in.

> Generate original high-definition 16:9 editorial photograph for Pass It On, a UAE resident-to-resident marketplace. Attached square PNG is the official brand mark to place exactly once on the image as a crisp small centred sticker on the front of one open box of gently used books and a toy, handed directly between two smiling adult neighbours. New viewpoint, closer waist-up three-quarter view from inside a leafy modern Dubai residential courtyard, with the exchange and clear box face centred in the safe crop. Premium real architectural lifestyle photography, authentic light, natural hands, detailed textures, deep green planting, gentle warm afternoon, high clarity without oversharpening. Background only architecture, palms, benches and soft daylight. No bins, trash, recycling containers, disposal gestures, generic recycling logos, written text, duplicate brand marks, watermark or UI. Make the emphasis on passing a useful object directly to a neighbour.

## Earlier artwork generation

Built-in image generation prompts, in the order of the neighbourhood illustration and marketplace still life.

Use case stylized-concept. Create a premium 3D clay-rendered isometric miniature diorama for a Dubai neighbourhood circular-economy brand website. Aqua-free warm editorial palette, dark pine green, sage, cream limestone, terra cotta, mustard. One circular stepped limestone island with two contemporary low-rise Dubai apartment buildings behind, miniature residents in foreground handing a cardboard moving box across a shared walkway, potted palms, a moss green sofa and a bicycle. Polished tactile matte clay and architectural model craft, soft golden daylight, strong shapes, friendly sophisticated art direction. Centered, camera elevated three-quarter, simple edges and generous margin all around, square composition, fully visible base. True transparent background isolated silhouette. No typography, no logos, no frames, no watermark.

Use case stylized-concept. Wide 3:2 premium editorial 3D clay render for a local secondhand marketplace website; one large olive green upholstered lounge chair, a terracotta angled floor lamp, stacked used books and cardboard moving box with no markings, styled on a low pale limestone plinth. Beautiful tactile matte surfaces, warm light, muted cream seamless studio with subtle shadows, a little dark pine green, playful uplifting geometry but sophisticated crafted object design. Centered furniture grouping with generous margin. No people, no words, no lettering, no UI, no watermark.
