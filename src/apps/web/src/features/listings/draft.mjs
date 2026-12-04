import { z } from "zod";
export const draftSchema = z
  .object({
    title: z.string().trim().min(1, "Enter a title"),
    description: z.string().trim().min(1, "Describe the item"),
    category: z.string().trim().min(1, "Suggest a category for this draft"),
    condition: z.string().min(1, "Select a condition"),
    priceType: z.enum(["FREE", "FIXED", "NEGOTIABLE"]),
    priceAmount: z.string(),
    collectBy: z.string(),
  })
  .superRefine((values, ctx) => {
    if (
      values.priceType !== "FREE" &&
      (!/^\d{1,10}(\.\d{1,2})?$/.test(values.priceAmount) ||
        Number(values.priceAmount) <= 0)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["priceAmount"],
        message: "Enter a positive AED amount with up to two decimal places",
      });
    }
  });
