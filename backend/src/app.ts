import express from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./config/env";
import { asyncHandler, sendOk } from "./utils";
import { checkDatabase } from "./config/db";
import { requestLogger } from "./middleware/requestLogger";
import { errorHandler, notFound } from "./middleware/errorHandler";
import authRoutes from "./modules/auth/auth.routes";
import resourceRoutes from "./modules/resources/resource.routes";

const app = express();
app.disable("x-powered-by");
app.use(helmet());
app.use(cors({ origin: env.FRONTEND_URL, credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(requestLogger);

app.get("/api/health", asyncHandler(async (_req, res) => {
  await checkDatabase();
  sendOk(res, { status: "healthy", database: "connected", timestamp: new Date().toISOString() });
}));
app.use("/api/auth", authRoutes);
app.use("/api/resources", resourceRoutes);

app.use(notFound);
app.use(errorHandler);
export default app;
