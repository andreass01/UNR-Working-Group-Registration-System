import { createClient as createLibSqlClient, Client as LibSqlClient, InValue } from "@libsql/client";
import { Pool } from "@neondatabase/serverless";
import path from "path";

export interface QueryResult {
  rows: Record<string, unknown>[];
  rowsAffected: number;
}

export interface DbClient {
  execute(query: string | { sql: string; args?: InValue[] }): Promise<QueryResult>;
}

let dbInstance: DbClient | null = null;
let isInitialized = false;

export function getDb(): DbClient {
  if (dbInstance) {
    return dbInstance;
  }

  const pgUrl = process.env.POSTGRES_URL || process.env.DATABASE_URL;

  if (pgUrl && (pgUrl.startsWith("postgres://") || pgUrl.startsWith("postgresql://"))) {
    // Neon PostgreSQL Cloud Database (Permanent on Vercel)
    const pool = new Pool({ connectionString: pgUrl });

    dbInstance = {
      async execute(query: string | { sql: string; args?: InValue[] }): Promise<QueryResult> {
        const sql = typeof query === "string" ? query : query.sql;
        const args = typeof query === "string" ? [] : query.args || [];

        // Convert SQLite ? placeholders to Postgres $1, $2, ...
        let paramIndex = 1;
        const pgSql = sql.replace(/\?/g, () => `$${paramIndex++}`);

        const result = await pool.query(pgSql, args);
        return {
          rows: result.rows as Record<string, unknown>[],
          rowsAffected: result.rowCount ?? 0,
        };
      },
    };
  } else {
    // LibSQL / Local SQLite fallback
    const localFile = path.resolve(process.cwd(), "unr_session.db");
    const libsqlClient: LibSqlClient = createLibSqlClient({
      url: process.env.TURSO_DATABASE_URL || `file:${localFile}`,
      authToken: process.env.TURSO_AUTH_TOKEN,
    });

    dbInstance = {
      async execute(query: string | { sql: string; args?: InValue[] }): Promise<QueryResult> {
        const res = await libsqlClient.execute(query);
        return {
          rows: res.rows as unknown as Record<string, unknown>[],
          rowsAffected: res.rowsAffected ?? 0,
        };
      },
    };
  }

  return dbInstance;
}

export async function initDb(): Promise<DbClient> {
  const db = getDb();
  if (isInitialized) {
    return db;
  }

  // Create tables with types supported by both Postgres and SQLite
  await db.execute(`
    CREATE TABLE IF NOT EXISTS groups (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT DEFAULT '',
      room TEXT DEFAULT '',
      max_participants INTEGER NOT NULL DEFAULT 20,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS participants (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT DEFAULT '',
      organization TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      group_id TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (group_id) REFERENCES groups(id) ON DELETE CASCADE
    );
  `);

  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_participants_group ON participants(group_id);
  `);
  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_participants_name ON participants(name);
  `);

  isInitialized = true;
  return db;
}
