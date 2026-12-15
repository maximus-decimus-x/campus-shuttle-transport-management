
import app from "./app";
import { env } from "./config/env";
import { pool, checkDatabase } from "./config/db";

async function start() {
  await checkDatabase();

  console.log("Database connection successful.");

  const server = app.listen(env.PORT, () => {
    console.log(`Campus Shuttle API listening on http://localhost:${env.PORT}`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

start().catch((error) => {
  console.error("Failed to start API:", error);
  process.exit(1);
});
