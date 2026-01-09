import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import ws from "ws";
import * as schema from "@shared/schema";

neonConfig.webSocketConstructor = ws;

function getConnectionString(): string {
  // Priority 1: Custom fallback (user-controlled, not runtime-managed)
  if (process.env.DB_CONNECTION_STRING) {
    console.log('[db] Using DB_CONNECTION_STRING');
    return process.env.DB_CONNECTION_STRING;
  }
  
  // Priority 2: Standard DATABASE_URL
  if (process.env.DATABASE_URL) {
    console.log('[db] Using DATABASE_URL');
    return process.env.DATABASE_URL;
  }
  
  // Priority 3: Construct from PG* variables
  const { PGHOST, PGDATABASE, PGUSER, PGPASSWORD, PGPORT } = process.env;
  if (PGHOST && PGDATABASE && PGUSER && PGPASSWORD) {
    console.log('[db] Constructing from PG* variables');
    const port = PGPORT || '5432';
    return `postgresql://${PGUSER}:${PGPASSWORD}@${PGHOST}:${port}/${PGDATABASE}?sslmode=require`;
  }
  
  console.error('[db] No database connection available. Env vars present:', {
    DB_CONNECTION_STRING: !!process.env.DB_CONNECTION_STRING,
    DATABASE_URL: !!process.env.DATABASE_URL,
    PGHOST: !!PGHOST,
    PGDATABASE: !!PGDATABASE,
    PGUSER: !!PGUSER,
    PGPASSWORD: !!PGPASSWORD
  });
  
  throw new Error(
    "No database connection available. Set DB_CONNECTION_STRING, DATABASE_URL, or PG* environment variables.",
  );
}

const connectionString = getConnectionString();
export const pool = new Pool({ connectionString });
export const db = drizzle({ client: pool, schema });
