import { z } from "zod";

export const updateTaskStatusSchema = z.object({
  status: z.enum(["done", "missed"], {
    message: "Status must be 'done' or 'missed'",
  }),
});

export const confidenceRatingSchema = z.object({
  rating: z.coerce
    .number()
    .int("Confidence rating must be a whole number")
    .min(1, "Rating must be between 1 and 5")
    .max(5, "Rating must be between 1 and 5"),
});
