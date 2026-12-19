import pg from 'pg';

const { Pool } = pg;

let pool;

export function getPool() {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error('DATABASE_URL is not set in environment variables.');
    }
    const isLocal =
      connectionString.includes('localhost') ||
      connectionString.includes('127.0.0.1');

    pool = new Pool({
      connectionString,
      ssl: isLocal ? false : { rejectUnauthorized: false },
      max: 5,
      idleTimeoutMillis: 10000,
    });
  }
  return pool;
}

export async function initDb() {
  const db = getPool();

  await db.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      eeu_id TEXT NOT NULL UNIQUE,
      phone_number TEXT,
      role TEXT NOT NULL,
      pin_hash TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
      rejection_reason TEXT,
      reviewed_by TEXT,
      reviewed_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await db.query(`
    ALTER TABLE users ADD COLUMN IF NOT EXISTS phone_number TEXT;
  `);

  await db.query(`
    CREATE INDEX IF NOT EXISTS idx_users_status ON users (status);
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      subject_type TEXT NOT NULL CHECK (subject_type IN ('user', 'admin')),
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      admin_email TEXT,
      expires_at TIMESTAMPTZ NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await db.query(`
    CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions (expires_at);
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS assessments (
      id SERIAL PRIMARY KEY,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      submitted_by_admin_email TEXT,
      project TEXT NOT NULL DEFAULT '',
      region TEXT NOT NULL DEFAULT '',
      zone TEXT NOT NULL DEFAULT '',
      woreda TEXT NOT NULL DEFAULT '',
      town TEXT NOT NULL DEFAULT '',
      office TEXT NOT NULL DEFAULT '',
      assessment_date TEXT NOT NULL DEFAULT '',
      total_score DOUBLE PRECISION,
      category TEXT,
      category_factor DOUBLE PRECISION,
      form_data JSONB NOT NULL,
      segments_data JSONB NOT NULL DEFAULT '[]'::jsonb,
      scores_data JSONB NOT NULL DEFAULT '{}'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await db.query(`
    CREATE INDEX IF NOT EXISTS idx_assessments_user_id ON assessments (user_id);
  `);

  await db.query(`
    CREATE INDEX IF NOT EXISTS idx_assessments_created_at ON assessments (created_at DESC);
  `);
}
