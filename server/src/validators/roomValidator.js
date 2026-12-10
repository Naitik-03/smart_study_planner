import { z } from "zod";

export const createRoomSchema = z.object({
  name: z.string().trim().min(2, "Room name must be at least 2 characters").max(120),
});

export const joinRoomSchema = z.object({
  joinCode: z
    .string()
    .trim()
    .toUpperCase()
    .min(4, "Join code is required")
    .max(16),
});
