import { AppError } from "../utils/appError.js";

export function validate(schema, target = "body") {
  return (req, _res, next) => {
    const result = schema.safeParse(req[target]);
    if (!result.success) {
      const firstIssue = result.error.issues?.[0]?.message || "Invalid request input";
      return next(new AppError(400, "VALIDATION_ERROR", firstIssue));
    }

    if (target === "query") {
      req.validatedQuery = result.data;
    } else {
      req[target] = result.data;
    }
    return next();
  };
}
