# Design system & UI parity rules

Canonical visual foundation for **Pass It On**. Resolves palette, copy and navigation drift across earlier wireframe boards and locks UI behavior to the security and privacy contracts.

## 1. Brand identity & copy
- **Product name**: Pass It On
- **Canonical tagline**: `Good things, another chapter.` (Use consistently in metadata, headers, landing hero and brand assets; retire variants such as *"Good things deserve another home."* and fix the *"Cursanity Neighbors"* typo in legacy icon sheets.)
- **Trust badge copy**: Always state **Cash on collection — no platform custody**; never imply escrow, online checkout or unverified property clearance.

## 2. Canonical color palette (Tailwind / CSS tokens)
| Token | Hex | Usage |
| --- | --- | --- |
| `--color-bg` | `#F7F3E8` | Soft Beige page canvas |
| `--color-surface` | `#FFFFFF` | Cards, modals, drawers, inputs |
| `--color-primary` | `#2F5D2A` | Forest Green primary actions, active nav, headings |
| `--color-primary-hover` | `#244920` | Primary button hover/focus |
| `--color-secondary` | `#7BA451` | Sage Green badges, eco accents, verified tags |
| `--color-accent` | `#D9B382` | Warm Sand highlights, secondary tags, moving-out accents |
| `--color-warning` | `#D97706` | Pending review, unit collision warning, expiry alert |
| `--color-danger` | `#B91C1C` | Disputes, rejections, consent withdrawal, destructive actions |
| `--color-text` | `#1C2A1E` | Body copy and primary labels |
| `--color-muted` | `#5C6B5E` | Secondary labels, masked placeholders, metadata |

## 3. Navigation shell & layout rules
- **Desktop shell**: Persistent left sidebar (`Discover`: Home, Marketplace, Offers & Services; `My Activity`: Sell an Item, Inbox, My Listings, Saved Items, Appointments, Transactions; `Community`: Community Support, Updates [P1], Guidelines, Settings) + top bar (search, community badge/switcher, notifications, profile). Do **not** use the horizontal-only top tab bar from early Offers/Product wireframe drafts.
- **Mobile shell**: Top header (menu, logo, notifications, inbox badge) + bottom navigation bar (`Home`, `Saved`, `+ Sell`, `Inbox`, `Profile`).
- **Community switcher**: Render as a read-only community badge when the resident has one approved membership; enable dropdown switching only when the user holds two or more active approved memberships.

## 4. UI-to-policy parity checklist
- **Onboarding & Pending**: Always route verified-phone new users through `/onboarding` (resident type, building, unit, optional move-out date, terms) before `/pending`. The `/pending` screen must **not** render a `"Go to Home"` button.
- **Phone-only OTP**: Sign-in and verification copy must reference **phone SMS OTP only** (never *"phone or email"*).
- **Chat privacy**: Never render a phone/voice call button in `/inbox/[id]` headers. Display **preferred chat hours** (`show_chat_availability`) rather than live online presence (`show_online_status` defaults to `false`).
- **Listing creation**: Enforce 1–8 photos + optional 30s video, 3 steps (`1. Item Details` → `2. Price & Pickup` → `3. Preview & Submit`), description, `FREE` price option, `collect_by` deadline for Urgent items, and dynamic category attributes.
- **Offers & Services**: In P0, provider cards show `"Verified by Community Admin"` and `"Enquire / Request Quote"` (no star ratings and no instant `"Book Service"` button).
- **Appointments & Transactions**: In P0, Appointments show `Inspection` and `Pickup` only (`Chat` appointments remain P1). Transactions distinguish `"Waiting for counterparty"` (`CONFIRMATION_PENDING`) from `"Completed"` (`MUTUALLY_CONFIRMED`).
- **Profile & Settings**: Passwordless Phone + OTP account controls (`Change Phone Number`, `Leave Community`, `Delete / Anonymize Account`); remove any `"password"` UI copy.
