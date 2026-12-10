import { z } from "zod";

export const createPomodoroSchema = z.object({
  taskId: z.coerce.number().int().positive().nullable().optional(),
  startedAt: z.string().datetime({ message: "Valid ISO startedAt timestamp is required" }),
  endedAt: z.string().datetime({ message: "Valid ISO endedAt timestamp is required" }),
  minutes: z.coerce
    .number()
    .int("Minutes must be a whole number")
    .min(1, "Session must be at least 1 minute")
    .max(180, "Session cannot exceed 180 minutes"),
});
