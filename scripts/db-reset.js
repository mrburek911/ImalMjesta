/**
 * Development helper: recreate all tables and load demo data.
 * Usage: npm run db:reset
 * (Equivalent to running db/schema.sql and db/seed.sql with psql.)
 */
import { readFile } from 'node:fs/promises';
import { pool } from '../server/db.js';

const files = ['db/schema.sql', 'db/seed.sql'];

try {
  for (const file of files) {
    const sql = await readFile(new URL(`../${file}`, import.meta.url), 'utf8');
    await pool.query(sql);
    console.log(`✔ ${file}`);
  }
} catch (err) {
  console.error('Database reset failed:', err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
