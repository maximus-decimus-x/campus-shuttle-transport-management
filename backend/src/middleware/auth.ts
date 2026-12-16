import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { AppError } from "../utils";

type AccessPayload = { sub: string; role: string; email: string; typ: "access" };
export function authenticate(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return next(new AppError(401, "Authentication required"));
  try {
    const payload = jwt.verify(header.slice(7), env.JWT_ACCESS_SECRET) as AccessPayload;
    if (payload.typ !== "access" || !payload.sub) throw new Error("Invalid access token");
    req.auth = { userId: Number(payload.sub), role: payload.role, email: payload.email };
    next();
  } catch {
    next(new AppError(401, "Invalid or expired access token"));
  }
}
export function allowRoles(...roles: string[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.auth) return next(new AppError(401, "Authentication required"));
    if (!roles.includes(req.auth.role)) return next(new AppError(403, "Insufficient permissions"));
    next();
  };
}
export const isManager = (role: string) => {
    const normalizedRole = role.trim().toLowerCase();

    return ["admin", "dispatcher"].includes(normalizedRole);
};
