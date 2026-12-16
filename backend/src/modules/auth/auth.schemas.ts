import { z } from "zod";
export const registerSchema = z.object({
  firstname: z.string().trim().min(1).max(50),
  lastname: z.string().trim().min(1).max(50),
  phone: z.string().trim().min(5).max(20),
  email: z.string().trim().email().max(50).transform(v => v.toLowerCase()),
  password: z.string().min(8).max(128),
  department: z.string().trim().min(1).max(50).optional(),
  batch: z.string().trim().min(1).max(20).optional()
}).strict();
export const loginSchema = z.object({
  email: z.string().email().max(50).transform(v => v.toLowerCase()),
  password: z.string().min(1).max(128)
}).strict();
export const refreshSchema = z.object({ refreshToken: z.string().min(20) }).strict();
