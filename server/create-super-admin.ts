import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { createPool } from './db';

const email = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
const name = process.env.SUPER_ADMIN_NAME?.trim();
const password = process.env.SUPER_ADMIN_PASSWORD;
const databaseUrl = process.env.MIGRATION_DATABASE_URL;

if (!databaseUrl) {
  throw new Error('MIGRATION_DATABASE_URL is required for the one-time Super Admin bootstrap');
}
if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  throw new Error('Set SUPER_ADMIN_EMAIL to a valid email address');
}
if (!name || name.length < 2 || name.length > 255) {
  throw new Error('Set SUPER_ADMIN_NAME to a name between 2 and 255 characters');
}
if (!password || password.length < 16 || password.length > 128 || password.toLowerCase() === email) {
  throw new Error('SUPER_ADMIN_PASSWORD must be 16–128 characters and must not equal the email');
}

// Capture the validated value before entering the async function so TypeScript
// retains the non-optional type across the closure boundary.
const validatedPassword: string = password;

const pool = createPool(databaseUrl);

async function bootstrap() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query("SELECT pg_advisory_xact_lock(7345621341235::bigint)");

    const existingAdmin = await client.query(
      "SELECT id FROM users WHERE role='super_admin' AND status='active' LIMIT 1",
    );
    if (existingAdmin.rowCount) {
      throw new Error('An active Super Admin already exists. Bootstrap is one-time and will not create another.');
    }

    const existingUser = await client.query(
      'SELECT id FROM users WHERE lower(email)=lower($1) LIMIT 1',
      [email],
    );
    if (existingUser.rowCount) {
      throw new Error('This email already belongs to an account. Bootstrap will not promote or overwrite an existing user.');
    }

    const passwordHash = await bcrypt.hash(validatedPassword, 12);
    await client.query(
      "INSERT INTO users(email,password_hash,name,role,status) VALUES($1,$2,$3,'super_admin','active')",
      [email, passwordHash, name],
    );
    await client.query('COMMIT');
    console.log('Initial Super Admin created. Remove SUPER_ADMIN_EMAIL, SUPER_ADMIN_NAME, and SUPER_ADMIN_PASSWORD from the environment now.');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

bootstrap().catch(error => {
  console.error('Super Admin bootstrap failed:', error instanceof Error ? error.message : 'Unknown error');
  process.exitCode = 1;
});
