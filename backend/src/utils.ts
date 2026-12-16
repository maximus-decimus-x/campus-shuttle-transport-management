import { Request, Response, NextFunction } from "express";
import { ZodError, ZodSchema } from "zod";

export class AppError extends Error {
  constructor(public statusCode: number, message: string, public details?: unknown) {
    super(message);
    this.name = "AppError";
  }
}
export const asyncHandler = (
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>
) => (req: Request, res: Response, next: NextFunction) =>
  Promise.resolve(fn(req, res, next)).catch(next);

export function validate(schema: ZodSchema, source: "body" | "params" | "query" = "body") {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join(".") || source,
        message: issue.message
      }));
      return next(new AppError(400, "Validation failed", details));
    }
    if (source === "query") (req as any).validatedQuery = result.data;
    else (req as any)[source] = result.data;
    next();
  };
}
export function sendOk(res: Response, data: unknown, status = 200) {
  return res.status(status).json({ success: true, data });
}
