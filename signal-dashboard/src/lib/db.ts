import Database from "better-sqlite3";
import path from "path";

let db: Database.Database | null = null;

function getDb(): Database.Database {
  if (!db) {
    const dbPath = process.env.DATABASE_PATH
      ? path.resolve(process.cwd(), process.env.DATABASE_PATH)
      : path.resolve(process.cwd(), "dev.db");
    db = new Database(dbPath);
    db.pragma("journal_mode = WAL");
  }
  return db;
}

export async function query<T = Record<string, unknown>>(
  sql: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  params?: any[]
): Promise<T[]> {
  const stmt = getDb().prepare(sql);
  const verb = sql.trimStart().slice(0, 6).toUpperCase();
  if (verb === "SELECT") {
    return stmt.all(...(params ?? [])) as T[];
  }
  stmt.run(...(params ?? []));
  return [];
}
