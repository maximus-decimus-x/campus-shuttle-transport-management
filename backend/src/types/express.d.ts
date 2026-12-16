import "express";
declare global {
  namespace Express {
    interface Request {
      auth?: { userId: number; role: string; email: string };
      validatedQuery?: Record<string, unknown>;
    }
  }
}
export {};
