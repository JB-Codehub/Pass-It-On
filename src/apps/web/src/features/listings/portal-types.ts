export type Media = { id: string; type: string };
export type Product = {
  id: string;
  title: string;
  description: string;
  condition: string;
  price_amount: string;
  price_type: string;
  status: string;
  version: number;
  category: string;
  media: Media[];
  reserved?: boolean;
  cross_community?: boolean;
  saved?: boolean;
  available_from?: string | null;
  available_until?: string | null;
  collect_by?: string | null;
};
export type Review = {
  id: string;
  name: string;
  status: string;
  version: number;
  title?: string;
  resident_type?: string;
  avatar?: string | null;
  last_login?: string | null;
  building?: string;
  unit?: string;
};
export type CommunitySettings = {
  id: string;
  version: number;
  address: string | null;
  location: string | null;
  about: string | null;
  rules: string | null;
  member_approval: string;
  post_approval: string;
  auto_category_id: string | null;
  auto_price_limit: string | null;
};
export type OwnedPost = Omit<Product, "category"> & {
  category_id: string;
  moderation_reason?: string | null;
  global_marketplace?: boolean;
};
export interface Workspace {
  composeDrafts?: {
    id: string;
    version: number;
    listing_id: string | null;
    listing_version: number | null;
    title: string;
    updated_at: string;
  }[];
  details?: CommunitySettings;
  stats?: {
    residents: number;
    pending: number;
    published: number;
    review: number;
    sold: number;
  };
  mine?: OwnedPost[];

  platform: boolean;
  canPost: boolean;
  canBuy: boolean;
  scope: string | null;
  csrf: string;
  profile: { name: string; avatar: string | null; version: number };
  communities: {
    id: string;
    name: string;
    slug: string;
    city?: string;
    cover?: string | null;
    status?: string;
    version?: number;
    canManage: boolean;
  }[];
  members: Review[];
  categories: Review[];
  items: Product[];
  invitations?: {
    id: string;
    max_uses: number;
    use_count: number;
    expires_at: string;
    revoked_at: string | null;
    expired: boolean;
  }[];
  administrators?: {
    id: string;
    name: string;
    avatar: string | null;
    last_login: string | null;
    community_id: string | null;
    role: "SUPER_ADMIN" | "COMMUNITY_ADMIN";
    version: number;
    status:
      | "ACTIVE"
      | "INACTIVE"
      | "SUSPENDED"
      | "REVOKED"
      | "INVITED"
      | "EXPIRED";
    self: boolean;
  }[];
  providers?: {
    id: string;
    name: string;
    valid_until: string;
    contact?: string;
    cleared: boolean;
    clearance_note?: string;
  }[];
  offers?: {
    id: string;
    title: string;
    description: string;
    provider: string;
    price_type: string;
    price_amount: string | null;
    status: string;
    version: number;
    visible: boolean;
  }[];
  announcements?: {
    id: string;
    title: string;
    body: string;
    starts_at?: string;
    expires_at?: string | null;
    pinned: boolean;
    notify: boolean;
    status: string;
    version: number;
    visible: boolean;
  }[];
}
export type Send = (
  body: Record<string, unknown>,
) => Promise<
  { id: string; version?: number; invitationIssued?: boolean } | undefined
>;
