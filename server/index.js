import 'dotenv/config';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cookieParser from 'cookie-parser';
import { getPool, initDb } from './db.js';
import {
  SESSION_COOKIE,
  createSession,
  deleteSession,
  formatPublicUser,
  getAdminConfig,
  getSessionCookieOptions,
  hashPin,
  resolveAuthContext,
  safeEquals,
  verifyPin,
} from './auth.js';
import { sendApprovalRequestEmail } from './mailer.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');

const app = express();
const port = Number(process.env.PORT || 3001);

app.set('trust proxy', 1);
app.use(express.json());
app.use(cookieParser());

let dbReadyPromise = null;

export function ensureDbInitialized() {
  if (!dbReadyPromise) {
    dbReadyPromise = initDb().catch((err) => {
      dbReadyPromise = null;
      throw err;
    });
  }
  return dbReadyPromise;
}

app.use('/api', async (_req, _res, next) => {
  try {
    await ensureDbInitialized();
    next();
  } catch (err) {
    next(err);
  }
});

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

async function requireAdmin(req, res, next) {
  try {
    const auth = await resolveAuthContext(req);
    if (!auth.authenticated || auth.kind !== 'admin') {
      return res.status(401).json({ error: 'Admin authentication required.' });
    }
    req.admin = auth.admin;
    return next();
  } catch (err) {
    return next(err);
  }
}

async function requireApprovedAuth(req, res, next) {
  try {
    const auth = await resolveAuthContext(req);
    if (!auth.authenticated) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (auth.kind === 'user' && auth.user?.status !== 'approved') {
      return res.status(403).json({ error: 'Account approval required.' });
    }
    req.auth = auth;
    return next();
  } catch (err) {
    return next(err);
  }
}

function formatAssessmentRow(row) {
  return {
    id: row.id,
    userId: row.user_id,
    submittedByAdminEmail: row.submitted_by_admin_email || null,
    user: row.user_id
      ? {
          id: row.user_id,
          firstName: row.u_first_name || '',
          lastName: row.u_last_name || '',
          eeuId: row.u_eeu_id || '',
          phoneNumber: row.u_phone_number || '',
          role: row.u_role || '',
        }
      : null,
    project: row.project,
    region: row.region,
    zone: row.zone,
    woreda: row.woreda,
    town: row.town,
    office: row.office,
    assessmentDate: row.assessment_date,
    totalScore: row.total_score,
    category: row.category,
    categoryFactor: row.category_factor,
    formData: row.form_data,
    segmentsData: row.segments_data || [],
    scoresData: row.scores_data || {},
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

app.get(
  '/api/health',
  asyncHandler(async (_req, res) => {
    const db = getPool();
    await db.query('SELECT 1');
    res.json({ ok: true });
  })
);

app.get(
  '/api/auth/me',
  asyncHandler(async (req, res) => {
    const auth = await resolveAuthContext(req);
    res.json(auth);
  })
);

app.post(
  '/api/auth/register',
  asyncHandler(async (req, res) => {
    const firstName = String(req.body?.firstName || '').trim();
    const lastName = String(req.body?.lastName || '').trim();
    const eeuId = String(req.body?.eeuId || '').trim();
    const phoneNumber = String(req.body?.phoneNumber || '').trim();
    const role = String(req.body?.role || '').trim();
    const pin = String(req.body?.pin || '');

    if (!firstName || !lastName || !eeuId || !phoneNumber || !role) {
      return res.status(400).json({
        error:
          'First name, father name, EEU ID, phone number, and role are all required.',
      });
    }

    if (phoneNumber.replace(/\D/g, '').length < 7) {
      return res.status(400).json({
        error: 'Please enter a valid phone number.',
      });
    }

    if (pin.length < 4) {
      return res.status(400).json({
        error: 'PIN / password must be at least 4 characters.',
      });
    }

    const db = getPool();
    const existing = await db.query(
      'SELECT id FROM users WHERE LOWER(eeu_id) = LOWER($1)',
      [eeuId]
    );
    if (existing.rows.length > 0) {
      return res.status(409).json({
        error: 'An account with this EEU ID already exists. Please sign in instead.',
      });
    }

    const pinHash = hashPin(pin);
    const { rows } = await db.query(
      `INSERT INTO users (first_name, last_name, eeu_id, phone_number, role, pin_hash, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'pending')
       RETURNING id, first_name, last_name, eeu_id, phone_number, role, status, rejection_reason,
                 reviewed_by, reviewed_at, created_at, updated_at`,
      [firstName, lastName, eeuId, phoneNumber, role, pinHash]
    );

    const user = formatPublicUser(rows[0]);
    const oldSession = req.cookies?.[SESSION_COOKIE];
    if (oldSession) await deleteSession(oldSession);

    const session = await createSession({
      subjectType: 'user',
      userId: user.id,
    });

    const origin =
      process.env.APP_URL ||
      req.get('origin') ||
      (req.get('host') ? `${req.protocol}://${req.get('host')}` : '');
    const adminUrl = origin ? `${origin.replace(/\/$/, '')}/admin` : '';

    await sendApprovalRequestEmail(user, adminUrl).catch((err) => {
      console.error('[mailer] Failed to send approval notification email:', err);
    });

    res.cookie(SESSION_COOKIE, session.id, getSessionCookieOptions());
    return res.status(201).json({
      authenticated: true,
      kind: 'user',
      user,
      admin: null,
      adminConfigured: getAdminConfig().configured,
    });
  })
);

app.post(
  '/api/auth/login',
  asyncHandler(async (req, res) => {
    const eeuId = String(req.body?.eeuId || '').trim();
    const pin = String(req.body?.pin || '');

    if (!eeuId || !pin) {
      return res.status(400).json({
        error: 'Enter both your EEU ID and PIN / password.',
      });
    }

    const db = getPool();
    const { rows } = await db.query(
      `SELECT id, first_name, last_name, eeu_id, phone_number, role, pin_hash, status,
              rejection_reason, reviewed_by, reviewed_at, created_at, updated_at
       FROM users
       WHERE LOWER(eeu_id) = LOWER($1)`,
      [eeuId]
    );

    const row = rows[0];
    if (!row || !verifyPin(pin, row.pin_hash)) {
      return res.status(401).json({
        error: 'Invalid EEU ID or PIN / password.',
      });
    }

    const oldSession = req.cookies?.[SESSION_COOKIE];
    if (oldSession) await deleteSession(oldSession);

    const session = await createSession({
      subjectType: 'user',
      userId: row.id,
    });

    res.cookie(SESSION_COOKIE, session.id, getSessionCookieOptions());
    return res.json({
      authenticated: true,
      kind: 'user',
      user: formatPublicUser(row),
      admin: null,
      adminConfigured: getAdminConfig().configured,
    });
  })
);

app.post(
  '/api/auth/admin-login',
  asyncHandler(async (req, res) => {
    const adminConfig = getAdminConfig();
    if (!adminConfig.configured) {
      return res.status(503).json({
        error:
          'Admin login is not configured yet. Set ADMIN_EMAIL and ADMIN_PASSWORD in .env and restart the server.',
      });
    }

    const email = String(req.body?.email || '').trim();
    const password = String(req.body?.password || '');

    if (!email || !password) {
      return res.status(400).json({
        error: 'Enter both admin email and password.',
      });
    }

    const emailMatch = safeEquals(
      email.toLowerCase(),
      adminConfig.email.toLowerCase()
    );
    const passwordMatch = safeEquals(password, adminConfig.password);

    if (!emailMatch || !passwordMatch) {
      return res.status(401).json({
        error: 'Invalid admin email or password.',
      });
    }

    const oldSession = req.cookies?.[SESSION_COOKIE];
    if (oldSession) await deleteSession(oldSession);

    const session = await createSession({
      subjectType: 'admin',
      adminEmail: adminConfig.email,
    });

    res.cookie(SESSION_COOKIE, session.id, getSessionCookieOptions());
    return res.json({
      authenticated: true,
      kind: 'admin',
      user: null,
      admin: { email: adminConfig.email },
      adminConfigured: true,
    });
  })
);

app.post(
  '/api/auth/logout',
  asyncHandler(async (req, res) => {
    const sessionId = req.cookies?.[SESSION_COOKIE];
    if (sessionId) await deleteSession(sessionId);
    res.clearCookie(SESSION_COOKIE, { path: '/' });
    res.json({ ok: true });
  })
);

app.post(
  '/api/assessments',
  requireApprovedAuth,
  asyncHandler(async (req, res) => {
    const formData = req.body?.formData;
    if (!formData || typeof formData !== 'object' || Array.isArray(formData)) {
      return res.status(400).json({ error: 'Invalid assessment form data.' });
    }

    const segmentsData = Array.isArray(req.body?.segmentsData)
      ? req.body.segmentsData
      : [];
    const scoresData =
      req.body?.scoresData && typeof req.body.scoresData === 'object'
        ? req.body.scoresData
        : {};

    const requiredFactors = ['road', 'terrain', 'climate', 'labor', 'remote'];
    const allFactorsPresent = requiredFactors.every(
      (k) =>
        scoresData[k] !== null &&
        scoresData[k] !== undefined &&
        Number.isFinite(Number(scoresData[k]))
    );

    const totalScore =
      req.body?.totalScore !== null &&
      req.body?.totalScore !== undefined &&
      Number.isFinite(Number(req.body.totalScore))
        ? Number(req.body.totalScore)
        : null;
    const category = req.body?.category
      ? String(req.body.category).trim()
      : null;
    const categoryFactor =
      req.body?.categoryFactor !== null &&
      req.body?.categoryFactor !== undefined &&
      Number.isFinite(Number(req.body.categoryFactor))
        ? Number(req.body.categoryFactor)
        : null;

    if (!allFactorsPresent || totalScore === null || !category) {
      return res.status(400).json({
        error:
          'Complete all 5 scoring factors (100% Completion Progress) before submitting.',
      });
    }

    const userId = req.auth.kind === 'user' ? req.auth.user.id : null;
    const adminEmail = req.auth.kind === 'admin' ? req.auth.admin.email : null;

    const db = getPool();
    const { rows } = await db.query(
      `INSERT INTO assessments (
         user_id, submitted_by_admin_email, project, region, zone, woreda, town,
         office, assessment_date, total_score, category, category_factor,
         form_data, segments_data, scores_data
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
       RETURNING *`,
      [
        userId,
        adminEmail,
        String(formData.project || '').trim(),
        String(formData.region || '').trim(),
        String(formData.zone || '').trim(),
        String(formData.woreda || '').trim(),
        String(formData.town || '').trim(),
        String(formData.office || '').trim(),
        String(formData.date || '').trim(),
        totalScore,
        category,
        categoryFactor,
        JSON.stringify(formData),
        JSON.stringify(segmentsData),
        JSON.stringify(scoresData),
      ]
    );

    return res.status(201).json({ assessment: formatAssessmentRow(rows[0]) });
  })
);

app.get(
  '/api/assessments/mine',
  requireApprovedAuth,
  asyncHandler(async (req, res) => {
    const db = getPool();
    const { rows } =
      req.auth.kind === 'user'
        ? await db.query(
            `SELECT * FROM assessments WHERE user_id = $1 ORDER BY created_at DESC`,
            [req.auth.user.id]
          )
        : await db.query(
            `SELECT * FROM assessments WHERE submitted_by_admin_email = $1 ORDER BY created_at DESC`,
            [req.auth.admin.email]
          );

    res.json({ assessments: rows.map(formatAssessmentRow) });
  })
);

app.get(
  '/api/admin/users',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const statusFilter = String(req.query.status || 'all').toLowerCase();
    const search = String(req.query.q || '').trim();
    const db = getPool();

    const countsRes = await db.query(`
      SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE status = 'pending')::int AS pending,
        COUNT(*) FILTER (WHERE status = 'approved')::int AS approved,
        COUNT(*) FILTER (WHERE status = 'rejected')::int AS rejected,
        (SELECT COUNT(*)::int FROM assessments) AS total_assessments
      FROM users
    `);

    const conditions = [];
    const params = [];

    if (['pending', 'approved', 'rejected'].includes(statusFilter)) {
      params.push(statusFilter);
      conditions.push(`u.status = $${params.length}`);
    }

    if (search) {
      params.push(`%${search}%`);
      const p = `$${params.length}`;
      conditions.push(
        `(u.first_name ILIKE ${p} OR u.last_name ILIKE ${p} OR u.eeu_id ILIKE ${p} OR u.phone_number ILIKE ${p} OR u.role ILIKE ${p})`
      );
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const usersRes = await db.query(
      `SELECT u.id, u.first_name, u.last_name, u.eeu_id, u.phone_number, u.role, u.status,
              u.rejection_reason, u.reviewed_by, u.reviewed_at, u.created_at, u.updated_at,
              COUNT(a.id)::int AS assessment_count,
              MAX(a.created_at) AS last_assessment_at
       FROM users u
       LEFT JOIN assessments a ON a.user_id = u.id
       ${whereClause}
       GROUP BY u.id
       ORDER BY
         CASE u.status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END,
         u.created_at DESC`,
      params
    );

    res.json({
      counts: {
        total: countsRes.rows[0].total,
        pending: countsRes.rows[0].pending,
        approved: countsRes.rows[0].approved,
        rejected: countsRes.rows[0].rejected,
        assessments: countsRes.rows[0].total_assessments,
      },
      users: usersRes.rows.map((row) => ({
        ...formatPublicUser(row),
        assessmentCount: row.assessment_count,
        lastAssessmentAt: row.last_assessment_at,
      })),
    });
  })
);

app.get(
  '/api/admin/assessments',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const userIdParam = req.query.userId ? Number(req.query.userId) : null;
    const search = String(req.query.q || '').trim();
    const db = getPool();

    const conditions = [];
    const params = [];

    if (Number.isInteger(userIdParam) && userIdParam > 0) {
      params.push(userIdParam);
      conditions.push(`a.user_id = $${params.length}`);
    }

    if (search) {
      params.push(`%${search}%`);
      const p = `$${params.length}`;
      conditions.push(
        `(a.project ILIKE ${p} OR a.region ILIKE ${p} OR a.zone ILIKE ${p} OR a.woreda ILIKE ${p} OR a.town ILIKE ${p} OR a.office ILIKE ${p} OR COALESCE(a.category, '') ILIKE ${p} OR COALESCE(u.first_name, '') ILIKE ${p} OR COALESCE(u.last_name, '') ILIKE ${p} OR COALESCE(u.eeu_id, '') ILIKE ${p} OR COALESCE(u.phone_number, '') ILIKE ${p})`
      );
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await db.query(
      `SELECT a.*,
              u.first_name AS u_first_name,
              u.last_name AS u_last_name,
              u.eeu_id AS u_eeu_id,
              u.phone_number AS u_phone_number,
              u.role AS u_role
       FROM assessments a
       LEFT JOIN users u ON a.user_id = u.id
       ${whereClause}
       ORDER BY a.created_at DESC`,
      params
    );

    res.json({ assessments: rows.map(formatAssessmentRow) });
  })
);

app.get(
  '/api/admin/users/:id/assessments',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const userId = Number(req.params.id);
    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({ error: 'Invalid user ID.' });
    }

    const db = getPool();
    const userRes = await db.query(
      `SELECT id, first_name, last_name, eeu_id, phone_number, role, status,
              rejection_reason, reviewed_by, reviewed_at, created_at, updated_at
       FROM users WHERE id = $1`,
      [userId]
    );

    if (userRes.rows.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const assessmentsRes = await db.query(
      `SELECT a.*,
              u.first_name AS u_first_name,
              u.last_name AS u_last_name,
              u.eeu_id AS u_eeu_id,
              u.phone_number AS u_phone_number,
              u.role AS u_role
       FROM assessments a
       LEFT JOIN users u ON a.user_id = u.id
       WHERE a.user_id = $1
       ORDER BY a.created_at DESC`,
      [userId]
    );

    return res.json({
      user: formatPublicUser(userRes.rows[0]),
      assessments: assessmentsRes.rows.map(formatAssessmentRow),
    });
  })
);

app.delete(
  '/api/admin/assessments/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const assessmentId = Number(req.params.id);
    if (!Number.isInteger(assessmentId) || assessmentId <= 0) {
      return res.status(400).json({ error: 'Invalid assessment ID.' });
    }

    const db = getPool();
    const result = await db.query(
      'DELETE FROM assessments WHERE id = $1 RETURNING id',
      [assessmentId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Assessment not found.' });
    }
    return res.json({ ok: true });
  })
);

app.post(
  '/api/admin/users/:id/approve',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const userId = Number(req.params.id);
    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({ error: 'Invalid user ID.' });
    }

    const db = getPool();
    const { rows } = await db.query(
      `UPDATE users
       SET status = 'approved',
           rejection_reason = NULL,
           reviewed_by = $2,
           reviewed_at = NOW(),
           updated_at = NOW()
       WHERE id = $1
       RETURNING id, first_name, last_name, eeu_id, phone_number, role, status, rejection_reason,
                 reviewed_by, reviewed_at, created_at, updated_at`,
      [userId, req.admin.email]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }

    return res.json({ user: formatPublicUser(rows[0]) });
  })
);

app.post(
  '/api/admin/users/:id/reject',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const userId = Number(req.params.id);
    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({ error: 'Invalid user ID.' });
    }

    const reason = String(req.body?.reason || '').trim() || null;
    const db = getPool();
    const { rows } = await db.query(
      `UPDATE users
       SET status = 'rejected',
           rejection_reason = $2,
           reviewed_by = $3,
           reviewed_at = NOW(),
           updated_at = NOW()
       WHERE id = $1
       RETURNING id, first_name, last_name, eeu_id, phone_number, role, status, rejection_reason,
                 reviewed_by, reviewed_at, created_at, updated_at`,
      [userId, reason, req.admin.email]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }

    return res.json({ user: formatPublicUser(rows[0]) });
  })
);

app.delete(
  '/api/admin/users/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const userId = Number(req.params.id);
    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({ error: 'Invalid user ID.' });
    }

    const db = getPool();
    const result = await db.query('DELETE FROM users WHERE id = $1 RETURNING id', [
      userId,
    ]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }
    return res.json({ ok: true });
  })
);

if (!process.env.VERCEL && fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api')) return next();
    return res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.use((err, _req, res, _next) => {
  console.error('[server error]', err);
  res.status(500).json({
    error: err.message || 'Internal server error.',
  });
});

if (!process.env.VERCEL && process.argv[1] === fileURLToPath(import.meta.url)) {
  ensureDbInitialized()
    .then(() => {
      app.listen(port, () => {
        console.log(`EEU auth & API server running on http://localhost:${port}`);
      });
    })
    .catch((err) => {
      console.error('Failed to initialize PostgreSQL database:', err);
      process.exit(1);
    });
}

export { app };
export default app;
