import { z } from "zod";
import { coordination } from "../listings/coordination.schema";
import { composeSave } from "../listings/compose-drafts";
import { kindSchema } from "./notifications";
const text = (max: number) => z.string().trim().min(1).max(max);
const scope = z.object({ communityId: z.uuid() });
const versioned = scope.extend({
  id: z.uuid(),
  version: z.number().int().positive(),
});
const communityFields = {
  address: z.string().trim().max(400).optional(),
  location: z.string().trim().max(200).optional(),
  about: z.string().trim().max(2000).optional(),
  rules: z.string().trim().max(5000).optional(),
  cover: z.string().min(4).max(4194304).optional(),
  memberApproval: z.enum(["MANUAL", "AUTO", "HYBRID"]).default("MANUAL"),
  postApproval: z.enum(["MANUAL", "AUTO", "HYBRID"]).default("MANUAL"),
  category: z.uuid().optional(),
  limit: z
    .string()
    .regex(/^\d{1,10}(\.\d{1,2})?$/)
    .optional(),
};
const postFields = {
  workingDraft: z
    .strictObject({ id: z.uuid(), version: z.number().int().positive() })
    .optional(),
  draft: z.boolean().optional(),
  availableFrom: z.iso.datetime().optional(),
  availableUntil: z.iso.datetime().optional(),
  collectBy: z.iso.datetime().optional(),
  globalMarketplace: z.boolean().optional(),
  title: text(120),
  description: text(2000),
  categoryId: z.uuid(),
  condition: z.enum(["Like new", "Good", "Fair"]),
  priceType: z.enum(["FREE", "FIXED", "NEGOTIABLE"]),
  amount: z.string().regex(/^\d{1,10}(\.\d{1,2})?$/),
  photo: z.string().min(4).max(1400000).optional(),
  media: z
    .array(
      z.strictObject({
        kind: z.enum(["image", "video"]),
        data: z.string().min(4).max(8400000),
      }),
    )
    .min(1)
    .max(8)
    .optional(),
};
export const commands = z
  .discriminatedUnion("operation", [
    composeSave,
    versioned
      .extend({ operation: z.literal("archive-compose-draft") })
      .strict(),
    scope
      .extend({
        operation: z.literal("set-saved-item"),
        listingId: z.uuid(),
        saved: z.boolean(),
      })
      .strict(),
    versioned
      .extend({
        operation: z.literal("review-handover-dispute"),
        decision: z.enum(["ESCALATE", "RELEASE"]),
        reason: text(1000),
      })
      .strict(),
    ...coordination,
    versioned.extend({ operation: z.literal("activate-community") }).strict(),
    scope
      .extend({
        operation: z.literal("read-notification"),
        id: z.uuid(),
        kind: kindSchema,
      })
      .strict(),
    scope
      .extend({
        operation: z.literal("notification-state"),
        action: z.enum(["read", "unread", "read-all", "delete"]),
        id: z.uuid().optional(),
      })
      .strict()
      .refine(
        (value) => (value.action === "read-all") === (value.id === undefined),
      ),
    scope
      .extend({
        operation: z.literal("notification-settings"),
        announcements: z.boolean(),
        chat: z.boolean(),
        appointments: z.boolean(),
        reservations: z.boolean(),
      })
      .strict(),
    versioned
      .extend({
        operation: z.literal("service-status"),
        status: z.enum(["ACTIVE", "INACTIVE", "ARCHIVED"]),
      })
      .strict(),
    versioned
      .extend({
        operation: z.literal("announcement-status"),
        status: z.enum(["PUBLISHED", "ARCHIVED"]),
      })
      .strict(),
    scope
      .extend({ operation: z.literal("revoke-invite"), id: z.uuid() })
      .strict(),
    z.strictObject({
      operation: z.literal("community"),
      name: text(100),
      slug: z
        .string()
        .max(80)
        .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
      city: text(100),
      ...communityFields,
    }),
    versioned
      .extend({
        operation: z.literal("community-settings"),
        ...communityFields,
      })
      .strict(),
    versioned.extend({ operation: z.literal("submit-draft") }).strict(),
    z
      .strictObject({
        operation: z.literal("invite-admin"),
        communityId: z.uuid().nullable(),
        role: z
          .enum(["SUPER_ADMIN", "COMMUNITY_ADMIN"])
          .default("COMMUNITY_ADMIN"),
        name: text(100),
        phone: z.string().regex(/^\+[1-9]\d{7,14}$/),
        tokenHash: z.string().regex(/^[a-f0-9]{64}$/),
        photo: z.string().min(4).max(4194304).optional(),
      })
      .refine(
        (data) => (data.role === "SUPER_ADMIN") === (data.communityId === null),
        { path: ["communityId"] },
      ),
    versioned
      .extend({
        operation: z.literal("admin-status"),
        status: z.enum(["ACTIVE", "SUSPENDED", "REVOKED"]),
        expectedStatus: z.enum(["ACTIVE", "SUSPENDED"]),
      })
      .strict(),
    scope
      .extend({
        operation: z.literal("invite"),
        maxUses: z.number().int().min(1).max(100).default(1),
        expiryDays: z.number().int().min(1).max(30).default(7),
        tokenHash: z
          .string()
          .regex(/^[a-f0-9]{64}$/)
          .optional(),
      })
      .strict(),
    versioned.extend({ operation: z.literal("approve-member") }).strict(),
    scope.extend({ operation: z.literal("suggest"), name: text(80) }).strict(),
    versioned.extend({ operation: z.literal("approve-category") }).strict(),
    scope.extend({ operation: z.literal("submit"), ...postFields }).strict(),
    versioned
      .extend({ operation: z.literal("edit-listing"), ...postFields })
      .strict(),
    z
      .object({
        communityId: z.uuid().nullable(),
        operation: z.literal("avatar"),
        photo: z.string().min(4).max(4194304),
        version: z.number().int().positive(),
      })
      .strict(),
    scope
      .extend({ operation: z.literal("grant"), memberId: z.uuid() })
      .strict(),
    scope
      .extend({
        operation: z.literal("provider"),
        name: text(120),
        note: text(400),
        contact: z.string().trim().max(240).optional(),
        until: z.iso.date(),
      })
      .strict(),
    scope
      .extend({
        operation: z.literal("offer"),
        providerId: z.uuid(),
        priceType: z.enum(["FIXED", "STARTING_FROM", "QUOTE"]).default("QUOTE"),
        amount: z
          .string()
          .regex(/^\d{1,10}(\.\d{1,2})?$/)
          .optional(),
        draft: z.boolean().default(false),
        categoryId: z.uuid(),
        title: text(120),
        description: text(2000),
      })
      .strict(),
    scope
      .extend({
        operation: z.literal("announce"),
        title: text(120),
        body: text(3000),
        startsAt: z.iso.datetime().optional(),
        expiresAt: z.iso.datetime().optional(),
        pinned: z.boolean().default(false),
        notify: z.boolean().default(false),
        draft: z.boolean().default(false),
      })
      .strict(),
    versioned
      .extend({ operation: z.literal("reject-post"), reason: text(400) })
      .strict(),
    versioned
      .extend({
        operation: z.literal("retire-post"),
        action: z.enum(["WITHDRAWN", "ARCHIVED"]),
      })
      .strict(),
    versioned.extend({ operation: z.literal("publish") }).strict(),
  ])
  .refine(
    (v) =>
      v.operation !== "save-compose-draft" ||
      (!!v.listingId === !!v.listingVersion &&
        (!v.media ||
          v.media.reduce((size, file) => size + file.url.length, 0) <=
            16000000)),
  )
  .refine(
    (v) =>
      v.operation !== "offer" ||
      (v.priceType === "QUOTE" ? !v.amount : Number(v.amount) > 0),
    { message: "Use a positive AED amount for priced services." },
  )
  .refine(
    (v) =>
      v.operation !== "announce" ||
      !v.startsAt ||
      !v.expiresAt ||
      Date.parse(v.expiresAt) > Date.parse(v.startsAt),
    { message: "The end time must follow the start time." },
  )
  .refine(
    (v) =>
      !("postApproval" in v) ||
      v.postApproval !== "HYBRID" ||
      !!(v.category && v.limit),
    { message: "Choose a category and maximum price for hybrid approval." },
  )
  .refine(
    (v) =>
      (v.operation !== "submit" && v.operation !== "edit-listing") ||
      (v.priceType === "FREE" ? Number(v.amount) === 0 : Number(v.amount) > 0),
    { message: "Check price and pricing mode." },
  )
  .refine(
    (v) =>
      (v.operation !== "submit" && v.operation !== "edit-listing") ||
      (v.media
        ? !v.photo &&
          v.media[0]?.kind === "image" &&
          v.media.filter((m) => m.kind === "video").length <= 1 &&
          v.media.reduce((n, m) => n + m.data.length, 0) <= 16000000
        : !!v.photo || v.operation === "edit-listing"),
    { message: "Choose a cover photo and up to eight files." },
  )
  .refine(
    (v) =>
      (v.operation !== "submit" && v.operation !== "edit-listing") ||
      (!!v.availableFrom === !!v.availableUntil &&
        (!v.availableFrom ||
          (Date.parse(v.availableFrom) < Date.parse(v.availableUntil!) &&
            (!v.collectBy ||
              Date.parse(v.availableUntil!) <= Date.parse(v.collectBy))))),
    {
      message:
        "Availability must end after it starts and by the collection deadline.",
    },
  );
export type Command = z.infer<typeof commands>;
