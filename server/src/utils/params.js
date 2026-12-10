import { AppError } from "./appError.js";

export function parsePositiveId(raw, label = "ID") {
  const num = Number(raw);
  if (!Number.isInteger(num) || num <= 0) {
    throw new AppError(400, "INVALID_ID", `Invalid ${label}`);
  }
  return num;
}
