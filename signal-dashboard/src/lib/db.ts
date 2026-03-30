import mysql from "mysql2/promise";
import fs from "fs";

let pool: mysql.Pool | null = null;

export function getPool(): mysql.Pool {
  if (!pool) {
    const sslCa = process.env.MYSQL_SSL_CA;
    pool = mysql.createPool({
      host: process.env.MYSQL_HOST,
      port: Number(process.env.MYSQL_PORT) || 3306,
      database: process.env.MYSQL_DATABASE,
      user: process.env.MYSQL_USER,
      password: process.env.MYSQL_PASSWORD,
      ssl: sslCa ? { ca: fs.readFileSync(sslCa) } : undefined,
      waitForConnections: true,
      connectionLimit: 5,
      connectTimeout: 10000,
    });
  }
  return pool;
}

export function resetPool() {
  if (pool) {
    pool.end().catch(() => {});
    pool = null;
  }
}

export async function query<T = Record<string, unknown>>(
  sql: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  params?: any[]
): Promise<T[]> {
  const p = getPool();
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [rows] = await p.execute(sql, (params ?? []) as any);
    return rows as T[];
  } catch (err) {
    // Reset pool on connection errors so next request gets fresh connections
    resetPool();
    throw err;
  }
}
