import { z } from "zod";

export const topicSuggestionsResponseSchema = z.object({
  suggestions: z
    .array(
      z.object({
        subjectName: z.string().trim().min(1).max(120),
        topics: z
          .array(
            z.object({
              name: z.string().trim().min(1).max(180),
              weight: z.number().int().min(1).max(5),
              estMinutes: z.number().int().min(15).max(360),
              reason: z.string().trim().min(1).max(240),
            })
          )
          .min(1)
          .max(25),
      })
    )
    .min(1),
});

export const weeklySummaryResponseSchema = z.object({
  summary: z.string().trim().min(10).max(500),
  focusTip: z.string().trim().min(5).max(240),
});

export const topicSuggestionsJsonSchema = {
  type: "object",
  properties: {
    suggestions: {
      type: "array",
      items: {
        type: "object",
        properties: {
          subjectName: { type: "string" },
          topics: {
            type: "array",
            items: {
              type: "object",
              properties: {
                name: { type: "string" },
                weight: { type: "integer" },
                estMinutes: { type: "integer" },
                reason: { type: "string" },
              },
              required: ["name", "weight", "estMinutes", "reason"],
            },
          },
        },
        required: ["subjectName", "topics"],
      },
    },
  },
  required: ["suggestions"],
};

export const weeklySummaryJsonSchema = {
  type: "object",
  properties: {
    summary: { type: "string" },
    focusTip: { type: "string" },
  },
  required: ["summary", "focusTip"],
};
