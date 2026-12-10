import { z } from "zod";

const datePattern = /^\d{4}-\d{2}-\d{2}$/;

function isValidIsoDate(value) {
  if (!datePattern.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value);
}

export const subjectInputSchema = z.object({
  name: z.string().trim().min(1, "Subject name is required").max(120),
  isWeak: z.boolean().default(false),
});

export const createExamSchema = z.object({
  title: z.string().trim().min(2, "Exam title must be at least 2 characters").max(180),
  examDate: z
    .string()
    .trim()
    .refine(isValidIsoDate, "Exam date must be a valid YYYY-MM-DD date"),
  goal: z.string().trim().min(2, "Study goal is required").max(500),
  dailyMinutes: z.coerce
    .number()
    .int("Daily minutes must be a whole number")
    .min(30, "Daily study time must be at least 30 minutes")
    .max(720, "Daily study time cannot exceed 720 minutes"),
  subjects: z
    .array(subjectInputSchema)
    .min(1, "Add at least one subject")
    .max(20, "Maximum 20 subjects per exam"),
});
