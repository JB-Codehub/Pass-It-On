export interface JourneyChapter {
  step: string;
  title: string;
  caption: string;
  uiBadge: string;
  uiDetail: string;
  image: string;
  alt: string;
}

export const JOURNEY_CHAPTERS: JourneyChapter[] = [
  {
    step: "01",
    title: "A resident no longer needs an item.",
    caption:
      "Before moving apartments, Nadia decides her favourite armchair deserves another home nearby.",
    uiBadge: "At home",
    uiDetail: "Good condition · Ready to pass on",
    image: "/assets/welcome/preloved-dubai-interior.webp",
    alt: "Sunlit living room with pre-loved furniture",
  },
  {
    step: "02",
    title: "The resident creates a listing.",
    caption:
      "She snaps two photos, chooses a community-approved category, and sets Saturday morning pickup slots.",
    uiBadge: "Listing drafted",
    uiDetail: "AED 1,450 · 2 pickup slots",
    image: "/assets/listings/lounge-chair.webp",
    alt: "Lounge chair photographed for a listing",
  },
  {
    step: "03",
    title: "The listing receives review where required.",
    caption:
      "If review is required, a community administrator checks the listing before it goes live.",
    uiBadge: "Admin reviewed",
    uiDetail: "Approved for community browsing",
    image: "/assets/admin/admin-workspace.webp",
    alt: "Community administrator reviewing a listing",
  },
  {
    step: "04",
    title: "A neighbour discovers the item.",
    caption:
      "Tariq, two buildings over, spots the chair in his community marketplace.",
    uiBadge: "Discovered nearby",
    uiDetail: "Building 4 · 3 min walk",
    image: "/assets/listings/lounge-chair.webp",
    alt: "Lounge chair shown in the marketplace",
  },
  {
    step: "05",
    title: "The buyer reserves it and schedules collection.",
    caption:
      "Tariq sends a quick enquiry, picks the 10:30 AM slot, and locks in a time-bound reservation.",
    uiBadge: "Reserved · Sat 10:30",
    uiDetail: "Slot confirmed · Private chat",
    image: "/assets/welcome/sections/chapter-five-courtyard.webp",
    alt: "Date palms and limestone apartments around a Dubai courtyard",
  },
  {
    step: "06",
    title: "Both residents complete the handover.",
    caption:
      "The neighbours meet in the courtyard to pass it on, then each confirms the handover in the app.",
    uiBadge: "Handover complete",
    uiDetail: "Second life begun",
    image: "/assets/welcome/armchair-second-home.webp",
    alt: "Neighbours carry an olive upholstered chair through a courtyard",
  },
];

export interface TrustPillar {
  id: string;
  title: string;
  summary: string;
  detail: string;
  icon: "shield" | "lock" | "check" | "badge" | "message" | "eye";
}

export const TRUST_PILLARS: TrustPillar[] = [
  {
    id: "resident-verification",
    title: "Membership approval",
    summary: "Your administrator sets how invited residents are approved.",
    detail:
      "Residents join through an invitation link or QR code. Communities set their own approval rules before residents can access the marketplace.",
    icon: "shield",
  },
  {
    id: "private-membership",
    title: "Private community membership",
    summary: "Your marketplace stays within your residential walls.",
    detail:
      "Listings, notices, and resident profiles are isolated per community. Outsiders cannot search or join uninvited.",
    icon: "lock",
  },
  {
    id: "admin-reviewed",
    title: "Admin-reviewed listings",
    summary: "Configurable moderation keeps quality and safety high.",
    detail:
      "Administrators can review every post or configure automatic approval rules by category and price.",
    icon: "check",
  },
  {
    id: "product-verification",
    title: "Product inspections",
    summary: "Inspection badges are planned.",
    detail:
      "The planned inspection workflow will let residents see when an item has been reviewed by an assigned verifier.",
    icon: "badge",
  },
  {
    id: "secure-communication",
    title: "Secure communication",
    summary: "Private in-app enquiries without exposing your phone number.",
    detail:
      "Arrange viewings, negotiate, and confirm collection slots inside the community inbox.",
    icon: "message",
  },
  {
    id: "privacy-controlled",
    title: "Private contact details",
    summary: "Chat without publishing a personal phone number.",
    detail:
      "Marketplace listings and resident chats stay within the community. You can agree on collection details in your private conversation.",
    icon: "eye",
  },
];

export interface LocalOffer {
  id: string;
  merchant: string;
  category: "Dining" | "Groceries" | "Wellness" | "Repairs";
  title: string;
  discount: string;
  terms: string;
  expiry: string;
  community: string;
  image: string;
  alt: string;
}

export const LOCAL_OFFERS: LocalOffer[] = [
  {
    id: "offer-roastery",
    merchant: "Al Samar Neighbourhood Roastery",
    category: "Dining",
    title: "Complimentary pastry with morning flat white",
    discount: "Resident Perk",
    terms: "Valid weekdays 7:30–11:00 AM for verified residents.",
    expiry: "Valid through 31 Dec",
    community: "The Greens & Views",
    image: "/assets/welcome/sections/offer-courtyard-coffee.webp",
    alt: "Neighbours sharing coffee and pastries in a garden courtyard",
  },
  {
    id: "offer-grocer",
    merchant: "Oasis Fresh Market",
    category: "Groceries",
    title: "15% off organic produce baskets",
    discount: "15% OFF",
    terms: "Minimum basket AED 120. Same-day community delivery.",
    expiry: "Valid through 15 Jan",
    community: "Arabian Ranches",
    image: "/assets/welcome/sections/offer-garden-produce.webp",
    alt: "Fresh vegetables in a basket at a neighbourhood garden market",
  },
  {
    id: "offer-tailor",
    merchant: "Courtyard Stitch & Repair",
    category: "Repairs",
    title: "20% off upholstery & cushion re-stitching",
    discount: "20% OFF",
    terms: "Applies to pre-loved furniture purchased on Pass It On.",
    expiry: "Valid through 28 Feb",
    community: "All Partner Communities",
    image: "/assets/welcome/sections/offer-upholstery-restitch.webp",
    alt: "Craftsperson re-stitching an olive cushion seam",
  },
  {
    id: "offer-salon",
    merchant: "Palm Shade Botanicals",
    category: "Wellness",
    title: "AED 50 off first home-plant repotting",
    discount: "AED 50 OFF",
    terms: "Includes ceramic pot check and organic soil.",
    expiry: "Valid through 30 Jan",
    community: "Jumeirah Park",
    image: "/assets/welcome/sections/offer-plant-repotting.webp",
    alt: "Hands repotting a leafy plant on a sunlit balcony",
  },
];

export interface LocalService {
  id: string;
  name: string;
  category:
    | "Furniture shifting"
    | "Packaging"
    | "Cleaning"
    | "Repairs"
    | "Maintenance"
    | "Delivery";
  provider: string;
  area: string;
  availability: string;
  rateHint: string;
  image: string;
  alt: string;
  description: string;
}

export const LOCAL_SERVICES: LocalService[] = [
  {
    id: "srv-shifting",
    name: "In-Community Furniture Shifting",
    category: "Furniture shifting",
    provider: "Al Wasl Careful Movers",
    area: "The Greens, Marina & JLT",
    availability: "Daily · 8 AM – 8 PM",
    rateHint: "From AED 120 / move",
    image: "/assets/welcome/sections/service-furniture-shifting.webp",
    alt: "Movers carrying a protected armchair through an apartment lobby",
    description:
      "Two-person padded-blanket team specializing in building-to-building handovers.",
  },
  {
    id: "srv-packing",
    name: "Eco-Crate & Fragile Packaging",
    category: "Packaging",
    provider: "Wrap & Pass Logistics",
    area: "Arabian Ranches & Mudon",
    availability: "Mon–Sat · Same-day drop",
    rateHint: "From AED 85 / bundle",
    image: "/assets/welcome/sections/service-eco-packing.webp",
    alt: "Reusable moving crates with cups wrapped in protective paper",
    description:
      "Reusable moving crates and biodegradable wrap for glassware, lamps, and electronics.",
  },
  {
    id: "srv-cleaning",
    name: "Deep Upholstery & Sofa Refresh",
    category: "Cleaning",
    provider: "PureHome Care Dubai",
    area: "All Dubai Communities",
    availability: "Daily · 2-hour slots",
    rateHint: "From AED 150 / sofa",
    image: "/assets/welcome/sections/service-upholstery-cleaning.webp",
    alt: "Upholstery cleaner treating a sofa with an extraction nozzle",
    description:
      "Steam sanitization before or after a pre-loved furniture handover.",
  },
  {
    id: "srv-repairs",
    name: "Timber & Appliance Tune-Up",
    category: "Repairs",
    provider: "Courtyard Handyman Co.",
    area: "Downtown, Old Town & JVC",
    availability: "Sun–Thu · 9 AM – 6 PM",
    rateHint: "From AED 95 / visit",
    image: "/assets/welcome/sections/service-home-repairs.webp",
    alt: "Technician tightening a cabinet hinge",
    description:
      "Quick hinge adjustments, lamp rewiring, and small appliance checks.",
  },
  {
    id: "srv-maintenance",
    name: "Balcony & Garden Care",
    category: "Maintenance",
    provider: "Greenline Villa Care",
    area: "The Lakes & Springs",
    availability: "Tue–Sun · Morning slots",
    rateHint: "From AED 140 / session",
    image: "/assets/welcome/sections/service-balcony-care.webp",
    alt: "Gardener pruning balcony plants in a Dubai residence",
    description:
      "Seasonal pruning, irrigation checks, and outdoor furniture oiling.",
  },
  {
    id: "srv-delivery",
    name: "Same-Day Neighbourhood Van",
    category: "Delivery",
    provider: "ShortHop UAE",
    area: "Dubai & Abu Dhabi",
    availability: "Daily · On-demand",
    rateHint: "From AED 65 / trip",
    image: "/assets/welcome/sections/service-local-delivery.webp",
    alt: "Worker unloading a parcel from a neighbourhood delivery van",
    description:
      "Door-to-door pickup and drop-off for bicycles, appliances, and boxed items.",
  },
];

export interface CommunityUpdate {
  id: string;
  tag:
    "Announcement" | "Event" | "Guideline" | "Local Update" | "Recommendation";
  title: string;
  summary: string;
  timeLabel: string;
}

export const COMMUNITY_UPDATES: CommunityUpdate[] = [
  {
    id: "upd-1",
    tag: "Event",
    title: "Saturday Courtyard Swap & Coffee Morning",
    summary:
      "Bring gently used children’s books and small homewares to the central lawn from 9:00 AM.",
    timeLabel: "This Saturday · Members only",
  },
  {
    id: "upd-2",
    tag: "Announcement",
    title: "New verified category: Balcony & Outdoor Shade",
    summary:
      "Approved by community administrators following 14 resident suggestions.",
    timeLabel: "Updated 2 days ago",
  },
  {
    id: "upd-3",
    tag: "Guideline",
    title: "Lobby handover etiquette & security desk sign-in",
    summary:
      "Please schedule bulky furniture pickups between 9 AM and 7 PM and notify concierge.",
    timeLabel: "Community standard",
  },
  {
    id: "upd-4",
    tag: "Recommendation",
    title: "Trusted bicycle tune-up before the cooler evenings",
    summary:
      "Three neighbours recommended Courtyard Handyman Co. for quick brake and tire checks.",
    timeLabel: "Resident note",
  },
];
