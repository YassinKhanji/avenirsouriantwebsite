import 'server-only';
import { Pool, types, type PoolClient, type QueryResultRow } from 'pg';

// Dates and times stay the text the centre wrote ("2026-10-04", "18:15"): no time zone can move them.
types.setTypeParser(1082, (v) => v);
types.setTypeParser(1083, (v) => v.slice(0, 5));
types.setTypeParser(20, Number);

let pool: Pool | undefined;

export const databaseConfigured = () => Boolean(process.env.DATABASE_URL);

function getPool(): Pool {
  if (!pool) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('DATABASE_URL is not set');
    pool = new Pool({
      connectionString: url.replace(/sslmode=(require|prefer|verify-ca)/, 'sslmode=verify-full'),
      max: 4,
      connectionTimeoutMillis: 8000,
      idleTimeoutMillis: 10_000,
    });
    pool.on('error', (e) => console.error('Database connection dropped:', e.name));
  }
  return pool;
}

export type Db = Pick<PoolClient, 'query'>;

export async function rows<T extends QueryResultRow = QueryResultRow>(sql: string, values: unknown[] = [], db?: Db): Promise<T[]> {
  return (await (db ?? getPool()).query<T>(sql, values)).rows;
}

export async function tx<T>(run: (db: Db) => Promise<T>): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query('begin');
    const out = await run(client);
    await client.query('commit');
    return out;
  } catch (e) {
    await client.query('rollback').catch(() => undefined);
    throw e;
  } finally {
    client.release();
  }
}
