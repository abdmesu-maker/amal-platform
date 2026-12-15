import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createPool } from './db';

const pool = createPool();

async function migrate() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const dir = path.resolve(process.cwd(), 'server/migrations');
    const files = (await fs.readdir(dir)).filter(file => file.endsWith('.sql')).sort();
    for (const file of files) {
      const sql = await fs.readFile(path.join(dir, file), 'utf8');
      await client.query(sql);
      console.log(`Applied ${file}`);
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

migrate().catch(error => {
  console.error(error);
  process.exit(1);
});
