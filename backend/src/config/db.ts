import { Pool, QueryResult, QueryResultRow, types } from "pg";

// Return DATE columns as YYYY-MM-DD so JSON does not shift them by timezone.
types.setTypeParser(1082, (value: string) => value);
import { env } from "./env";

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  ssl: env.DB_SSL === "true" ? { rejectUnauthorized: false } : undefined,
  max: 15,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
  application_name: "campus-shuttle-api"
});
pool.on("error", (error) => console.error("Unexpected PostgreSQL pool error:", error));

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string, values: unknown[] = []
): Promise<QueryResult<T>> {
  return pool.query<T>(text, values);
}
export async function checkDatabase(): Promise<void> {
  await query("SELECT 1");
}

// DB_SCHEMA is validated as an identifier in env.ts before being used here.
export const DB_SCHEMA_SQL = `"${env.DB_SCHEMA.replace(/"/g, '""')}"`;
