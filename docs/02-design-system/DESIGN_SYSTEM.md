# UI/UX design system — proposed

## Inline feedback

- Use an **Error** for a failed action or initial load. Explain what happened and how the user can proceed. Announce the message with an assertive alert and associate field errors with their controls.
- Use a **Warning** for a temporary restriction or when the last loaded results are still visible. Announce it politely and provide a retry when useful.
- Use **Success** after the server confirms the change. Announce it politely.
- Keep feedback near the action. Use text labels alongside color, preserve form values on failure, and keep the last loaded results visible during a background refresh. Reserve space in forms where messages would otherwise move the submit button. Use static notices with no blinking or flashing.
Pass It On is a human, sustainable, community-first consumer product. Avoid borders around each section, nested cards, universal pills, excessive shadows, repetitive dashboard grids. Use open surfaces, large photography, natural content rhythm and clear visual focal point. Palette forest #193F32, sand #F6F3E9, sage #B8C7A4, terracotta #D98261, ink #222822. Verify contrast before use (terracotta decorative, not small text by default). Display Fraunces or equivalent serif; body Inter/Manrope or system sans. 4px spacing base; section whitespace 24–64px; content max 1440px, accessible text 16px, 44px touch controls. Border only for input grouping, tables, dialogs or meaningful boundaries. Use semantic landmarks and text labels. Product card images 4:3, image first; title/price outside; no card border by default. UI state: skeleton only on initial loading, keep data on refresh, explicit empty/error/forbidden/offline, toast announced. Desktop navigation sidebar for dense staff only, resident slim header; mobile bottom navigation, safe-area inset, bottom sheets. Responsive screenshots 360/390/768/1024/1440/1920 widths. Motion: button 100ms, hover 150–250ms, drawer 220–250ms, transitions 180–220ms; respect reduced motion, no blocking. Product verification badge has icon + text + accessible explanation; do not conflate member verification and product inspection.

## Five reference compositions
- Resident home: editorial hero (one focal image, warm serif heading), latest items, free/urgent discovery, community activity; no giant boxed dashboard.
- Marketplace: search/categories and sorting, borderless photography grid, compact filter sheet; no huge hero on results.
- Details: large gallery, price and condition, seller alias, verified badge and inspection limitations, sticky mobile actions, share safe deep link.
- Create listing: conversational headings, camera-first, single minimal form or two steps + preview, no category-specific fields.
- Admin dashboard: operational queue prioritized by required action, concise metrics, tables, drawers; no decorative chart without purpose.

Actual approved reference images are not included; textual wireframes and layout guidance are proposed, visual approval remains mandatory.
