import { z } from "zod";
export const invitationToken = z
  .string()
  .regex(/^[A-Za-z0-9_-]{22}(?:[A-Za-z0-9_-]{21})?$/);
const field = (max: number) => z.string().trim().min(1).max(max);
export const registration = z
  .object({
    token: invitationToken,
    name: field(100),
    phone: z
      .string()
      .max(40)
      .transform((v) => v.trim().replace(/[ ()-]/g, ""))
      .pipe(z.string().regex(/^\+[1-9]\d{7,14}$/)),
    password: z.string().min(12).max(128),
    confirmPassword: z.string().min(1).max(128),
    residentType: z.enum(["TENANT", "OWNER", "HOUSEHOLD"]),
    building: field(100),
    unit: field(40),
  })
  .strict()
  .refine((v) => v.confirmPassword === v.password, {
    path: ["confirmPassword"],
    message: "Passwords must match.",
  });
export type Registration = z.infer<typeof registration>;
