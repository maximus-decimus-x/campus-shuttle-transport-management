import { ErrorRequestHandler, Request, Response, NextFunction } from "express";
import { AppError } from "../utils";
import { env } from "../config/env";

export const notFound = (_req: Request, _res: Response, next: NextFunction) =>
  next(new AppError(404, "Route not found"));

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error?.code === "23505") {
    res.status(400).json({ success: false, error: { message: "A record with this unique value already exists." } });
    return;
  }
  if (error?.code === "23503" || error?.code === "23514" || error?.code === "22P02") {
    res.status(400).json({ success: false, error: { message: "The supplied data violates a database constraint." } });
    return;
  }
  const status = error instanceof AppError ? error.statusCode : 500;
  const body: Record<string, unknown> = {
    success: false,
    error: { message: error instanceof AppError ? error.message : "Internal server error" }
  };
  if (error instanceof AppError && error.details) (body.error as any).details = error.details;
  if (env.NODE_ENV !== "production" && !(error instanceof AppError)) {
    (body.error as any).debug = error instanceof Error ? error.message : String(error);
  }
  res.status(status).json(body);
};
