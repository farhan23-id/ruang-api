import type { RequestHandler } from "express";
import type { ZodType } from "zod";
import { AppError } from "../utils/app-error.js";

type Schemas = { body?: ZodType; query?: ZodType; params?: ZodType };

export function validate(schemas: Schemas): RequestHandler {
  return (req, res, next) => {
    const details: { field: string; message: string }[] = [];
    const validated: Record<string, unknown> = {};

    for (const source of ["body", "query", "params"] as const) {
      const schema = schemas[source];
      if (!schema) continue;

      const result = schema.safeParse(req[source]);
      if (result.success) {
        validated[source] = result.data;
      } else {
        for (const issue of result.error.issues) {
          details.push({
            field: [source, ...issue.path].join("."),
            message: issue.message,
          });
        }
      }
    }

    if (details.length > 0) {
      return next(new AppError(400, "Validasi gagal", details));
    }

    res.locals.validated = validated;
    next();
  };
}
