import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createPool } from './db';

const pool = createPool(process.env.MIGRATION_DATABASE_URL || process.env.DATABASE_URL);
const MIGRATION_LOCK_KEY = '7345621341234';

async function migrate() {
  const client = await pool.connect();
  let transactionOpen = false;
  try {
    await client.query('BEGIN');
    transactionOpen = true;
    await client.query('SELECT pg_advisory_xact_lock($1::bigint)', [MIGRATION_LOCK_KEY]);
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        filename varchar(255) PRIMARY KEY,
        checksum varchar(64) NOT NULL,
        applied_at timestamptz NOT NULL DEFAULT now()
      )
    `);

    const dir = path.resolve(process.cwd(), 'server/migrations');
    const files = (await fs.readdir(dir)).filter(file => file.endsWith('.sql')).sort();
    for (const file of files) {
      const sql = await fs.readFile(path.join(dir, file), 'utf8');
      const checksum = crypto.createHash('sha256').update(sql).digest('hex');
      const existing = await client.query(
        'SELECT checksum FROM schema_migrations WHERE filename=$1',
        [file],
      );
      if (existing.rows[0]) {
        if (existing.rows[0].checksum !== checksum) {
          throw new Error(`Applied migration ${file} was modified. Create a new migration instead.`);
        }
        console.log(`Skipped ${file} (already applied)`);
        continue;
      }

      await client.query(sql);
      await client.query(
        'INSERT INTO schema_migrations(filename,checksum) VALUES($1,$2)',
        [file, checksum],
      );
      console.log(`Applied ${file}`);
    }

    await client.query('COMMIT');
    transactionOpen = false;
  } catch (error) {
    if (transactionOpen) await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

migrate().catch(error => {
  console.error('Database migration failed:', error);
  process.exitCode = 1;
});
