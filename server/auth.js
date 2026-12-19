import crypto from 'node:crypto';
import { getPool } from './db.js';

export const SESSION_COOKIE = 'eeu_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function hashPin(pin) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(pin), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPin(pin, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, originalHex] = storedHash.split(':');
  if (!salt || !originalHex) return false;
  const derived = crypto.scryptSync(String(pin), salt, 64);
  const original = Buffer.from(originalHex, 'hex');
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

export function safeEquals(a, b) {
  const hashA = crypto.createHash('sha256').update(String(a)).digest();
  const hashB = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export function getAdminConfig() {
  const email = (process.env.ADMIN_EMAIL || '').trim();
  const password = process.env.ADMIN_PASSWORD || '';
  return {
    configured: Boolean(email && password),
    email,
    password,
  };
}

export function getSessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_TTL_MS,
  };
}

export async function createSession({ subjectType, userId = null, adminEmail = null }) {
  const db = getPool();
  const id = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await db.query(
    `INSERT INTO sessions (id, subject_type, user_id, admin_email, expires_at)
     VALUES ($1, $2, $3, $4, $5)`,
    [id, subjectType, userId, adminEmail, expiresAt]
  );

  return { id, expiresAt };
}

export async function deleteSession(sessionId) {
  if (!sessionId) return;
  const db = getPool();
  await db.query('DELETE FROM sessions WHERE id = $1', [sessionId]);
}

export function formatPublicUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    eeuId: row.eeu_id,
    phoneNumber: row.phone_number || '',
    role: row.role,
    status: row.status,
    rejectionReason: row.rejection_reason,
    reviewedBy: row.reviewed_by,
    reviewedAt: row.reviewed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function resolveAuthContext(req) {
  const adminConfig = getAdminConfig();
  const sessionId = req.cookies?.[SESSION_COOKIE];
  if (!sessionId) {
    return {
      authenticated: false,
      kind: null,
      user: null,
      admin: null,
      adminConfigured: adminConfig.configured,
    };
  }

  const db = getPool();
  const { rows } = await db.query(
    `SELECT id, subject_type, user_id, admin_email, expires_at
     FROM sessions
     WHERE id = $1`,
    [sessionId]
  );

  const session = rows[0];
  if (!session || new Date(session.expires_at).getTime() <= Date.now()) {
    if (session) {
      await db.query('DELETE FROM sessions WHERE id = $1', [sessionId]);
    }
    return {
      authenticated: false,
      kind: null,
      user: null,
      admin: null,
      adminConfigured: adminConfig.configured,
    };
  }

  if (session.subject_type === 'admin') {
    if (
      !adminConfig.configured ||
      !session.admin_email ||
      !safeEquals(session.admin_email.toLowerCase(), adminConfig.email.toLowerCase())
    ) {
      return {
        authenticated: false,
        kind: null,
        user: null,
        admin: null,
        adminConfigured: adminConfig.configured,
      };
    }

    return {
      authenticated: true,
      kind: 'admin',
      user: null,
      admin: { email: session.admin_email },
      adminConfigured: adminConfig.configured,
    };
  }

  const userRes = await db.query(
    `SELECT id, first_name, last_name, eeu_id, phone_number, role, status, rejection_reason,
            reviewed_by, reviewed_at, created_at, updated_at
     FROM users
     WHERE id = $1`,
    [session.user_id]
  );

  const userRow = userRes.rows[0];
  if (!userRow) {
    await db.query('DELETE FROM sessions WHERE id = $1', [sessionId]);
    return {
      authenticated: false,
      kind: null,
      user: null,
      admin: null,
      adminConfigured: adminConfig.configured,
    };
  }

  return {
    authenticated: true,
    kind: 'user',
    user: formatPublicUser(userRow),
    admin: null,
    adminConfigured: adminConfig.configured,
  };
}
