import { z } from "zod";

export const updateProfile = z.strictObject({
  name: z.string().trim().min(1).max(100),
  version: z.number().int().positive(),
  photo: z
    .string()
    .min(4)
    .max(4194304)
    .regex(/^[A-Za-z0-9+/]+={0,2}$/)
    .nullable()
    .optional(),
  passwordChange: z
    .strictObject({
      current: z.string().min(1).max(128),
      next: z.string().min(12).max(128),
      confirmation: z.string().max(128),
    })
    .refine(
      (value) =>
        value.next === value.confirmation && value.current !== value.next,
      {
        path: ["confirmation"],
        message: "Choose a different password and confirm it.",
      },
    )
    .optional(),
});
