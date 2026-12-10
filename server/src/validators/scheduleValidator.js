import { z } from "zod";

const isoDate = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD");

export const scheduleRangeQuerySchema = z.object({
  from: isoDate.optional(),
  to: isoDate.optional(),
});
