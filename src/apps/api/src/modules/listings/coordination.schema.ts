import { z } from "zod";
const scope = z.object({ communityId: z.uuid() });
const thread = scope.extend({ conversationId: z.uuid() });
const response = thread.extend({
  id: z.uuid(),
  decision: z.enum(["ACCEPT", "DECLINE", "CANCEL"]),
});
export const coordination = [
  scope
    .extend({ operation: z.literal("start-chat"), listingId: z.uuid() })
    .strict(),
  thread
    .extend({
      operation: z.literal("send-message"),
      body: z.string().trim().min(1).max(2000),
    })
    .strict(),
  thread
    .extend({
      operation: z.literal("propose-appointment"),
      kind: z.enum(["INSPECTION", "PICKUP"]),
      startsAt: z.iso.datetime(),
      endsAt: z.iso.datetime(),
    })
    .strict(),
  response.extend({ operation: z.literal("respond-appointment") }).strict(),
  thread
    .extend({
      operation: z.literal("report-missed-appointment"),
      appointmentId: z.uuid(),
      agree: z.literal(true),
    })
    .strict(),
  thread
    .extend({
      operation: z.literal("request-appointment-change"),
      appointmentId: z.uuid(),
      startsAt: z.iso.datetime(),
      endsAt: z.iso.datetime(),
      reason: z.string().trim().max(400).optional(),
    })
    .strict(),
  response
    .extend({ operation: z.literal("respond-appointment-change") })
    .strict(),
  thread
    .extend({
      operation: z.literal("request-reservation"),
      amount: z.string().regex(/^\d{1,10}(\.\d{1,2})?$/),
      agree: z.literal(true),
    })
    .strict(),
  response.extend({ operation: z.literal("respond-reservation") }).strict(),
  thread
    .extend({
      operation: z.literal("open-handover-dispute"),
      reservationId: z.uuid(),
      reason: z.enum(["ITEM", "CASH", "OTHER"]),
      description: z.string().trim().min(1).max(1000),
    })
    .strict(),
  thread
    .extend({
      operation: z.literal("confirm-handover"),
      reservationId: z.uuid(),
      itemConfirmed: z.literal(true),
      agree: z.literal(true),
      cashConfirmed: z.literal(true).optional(),
      amount: z
        .string()
        .regex(/^\d{1,10}(\.\d{1,2})?$/)
        .optional(),
      note: z.string().trim().max(400).optional(),
    })
    .strict(),
] as const;
export type Coordination = z.infer<(typeof coordination)[number]>;
export const isCoordination = (value: {
  operation: string;
}): value is Coordination =>
  coordination.some(
    (schema) => schema.shape.operation.value === value.operation,
  );
