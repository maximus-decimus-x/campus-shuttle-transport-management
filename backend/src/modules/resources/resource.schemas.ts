import { z } from "zod";
const positiveId = z.coerce.number().int().positive();
export const idParamSchema = z.object({ id: positiveId, resource: z.string().regex(/^[a-z-]+$/) });
export const resourceParamSchema = z.object({ resource: z.string().regex(/^[a-z-]+$/) });
export const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
  sort: z.string().regex(/^[A-Za-z_]+$/).optional(),
  order: z.enum(["asc","desc","ASC","DESC"]).default("asc"),
  status: z.string().trim().max(40).optional(),
  routeid: z.coerce.number().int().positive().optional(),
  tripsid: z.coerce.number().int().positive().optional(),
  vehicleid: z.coerce.number().int().positive().optional()
}).strict();
export function bodySchema(fields: Record<string, z.ZodTypeAny>, required: string[]) {
  const shape: Record<string, z.ZodTypeAny> = {};
  for (const [key, schema] of Object.entries(fields)) shape[key] = required.includes(key) ? schema : schema.optional();
  return z.object(shape).strict();
}
export const stringField = (max = 200) => z.string().trim().min(1).max(max);
export const nullableText = (max = 2000) => z.string().max(max).nullable();
export const intField = z.coerce.number().int();
export const positiveIntField = z.coerce.number().int().positive();
export const nonNegativeIntField = z.coerce.number().int().min(0);
export const nonNegativeNumberField = z.coerce.number().min(0);
export const dateField = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
export const timeField = z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/);
export const timestampField = z.string().datetime().or(z.string().min(10).max(30));
export const booleanField = z.boolean();
