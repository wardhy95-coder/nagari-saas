import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as appSchema from "./schema";
import { authRelations } from "./schema/auth-schema";

// Connection pool PostgreSQL (Node.js runtime, bukan Edge)
export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

/**
 * Drizzle ORM instance.
 * Relasi better-auth (authRelations) digabungkan dengan relasi aplikasi.
 */
export const db = drizzle(pool, {
  schema: appSchema,
});

export type DB = typeof db;