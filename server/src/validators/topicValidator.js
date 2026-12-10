import { z } from "zod";

const topicItemSchema = z.object({
  subjectId: z.coerce.number().int().positive("Valid subjectId is required"),
  name: z.string().trim().min(1, "Topic name is required").max(180),
  weight: z.coerce.number().int().min(1).max(5).default(3),
  estMinutes: z.coerce.number().int().min(15).max(600).default(60),
  confidence: z.coerce.number().int().min(1).max(5).default(3),
});

export const createTopicsSchema = z.object({
  topics: z
    .array(topicItemSchema)
    .min(1, "Add at least one topic")
    .max(100, "Maximum 100 topics per batch"),
});

export const updateTopicSchema = z
  .object({
    name: z.string().trim().min(1).max(180).optional(),
    weight: z.coerce.number().int().min(1).max(5).optional(),
    estMinutes: z.coerce.number().int().min(15).max(600).optional(),
    confidence: z.coerce.number().int().min(1).max(5).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update",
  });

export const suggestTopicsSchema = z
  .object({
    subjectId: z.coerce.number().int().positive().optional(),
  })
  .optional()
  .default({});
