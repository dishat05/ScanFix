import { Router } from 'express';
import { OAuth2Client } from 'google-auth-library';
import {
  ADMIN_LOGIN_ID,
  ADMIN_LOGIN_PASSWORD,
  GOOGLE_CLIENT_ID,
  IS_PRODUCTION,
} from '../config.js';
import { readDb, updateDb } from '../db/store.js';
import {
  clearSessionCookie,
  hashPassword,
  requireAuth,
  sanitizeUser,
  setSessionCookie,
  signToken,
  verifyPassword,
} from '../middleware/auth.js';

const router = Router();
let googleClient = GOOGLE_CLIENT_ID ? new OAuth2Client(GOOGLE_CLIENT_ID) : null;

function getGoogleClient() {
  if (!GOOGLE_CLIENT_ID) return null;
  if (!googleClient) googleClient = new OAuth2Client(GOOGLE_CLIENT_ID);
  return googleClient;
}

function findOrCreateGoogleUser({ email, name, googleSub = null, picture = null }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const derivedName =
    String(name || '').trim() ||
    cleanEmail
      .split('@')[0]
      .replace(/[._-]+/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());

  let user = null;
  updateDb((draft) => {
    user = draft.users.find(
      (u) =>
        (googleSub && u.googleSub === googleSub) ||
        u.email.toLowerCase() === cleanEmail
    );

    // NEVER touch or elevate admin accounts via Google login
    if (user && user.role === 'admin') return draft;

    if (!user) {
      user = {
        id: `usr-g-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: derivedName,
        email: cleanEmail,
        googleSub: googleSub || null,
        picture: picture || null,
        passwordHash: hashPassword(`google-${Date.now()}`),
        role: 'user', // Strictly regular tracking user — NEVER admin
        subRole: 'student',
        authProvider: googleSub ? 'google' : 'google_local',
        active: true,
        createdAt: new Date().toISOString(),
      };
      draft.users.push(user);
    } else {
      if (googleSub && !user.googleSub) user.googleSub = googleSub;
      if (picture) user.picture = picture;
      if (name && String(name).trim()) user.name = String(name).trim();
    }

    user.lastLoginAt = new Date().toISOString();

    // Auto-link any prior no-login QR complaints raised with this same email
    for (const t of draft.tickets) {
      if (t.reporterEmail && t.reporterEmail.toLowerCase() === cleanEmail && !t.reporterId) {
        t.reporterId = user.id;
      }
    }
    return draft;
  });

  return user;
}

// Public auth config — exposes ONLY non-secret public flags/client ID
router.get('/config', (req, res) => {
  res.json({
    googleClientId: GOOGLE_CLIENT_ID || null,
    googleLiveEnabled: Boolean(GOOGLE_CLIENT_ID),
    localPickerEnabled: !GOOGLE_CLIENT_ID && !IS_PRODUCTION,
  });
});

// POST /api/auth/google — Real Google OAuth 2.0 ID token verification via google-auth-library
router.post('/google', async (req, res) => {
  const { credential } = req.body || {};
  const client = getGoogleClient();

  if (!client || !GOOGLE_CLIENT_ID) {
    return res.status(503).json({
      error: 'Live Google OAuth requires GOOGLE_CLIENT_ID in .env.',
    });
  }
  if (!credential || typeof credential !== 'string') {
    return res.status(400).json({ error: 'Missing Google ID token.' });
  }

  let payload;
  try {
    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: GOOGLE_CLIENT_ID,
    });
    payload = ticket.getPayload();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired Google ID token.' });
  }

  if (!payload?.email || !payload?.sub || payload.email_verified !== true) {
    return res.status(403).json({ error: 'Google account email is not verified.' });
  }

  const email = String(payload.email).trim().toLowerCase();
  if (email === ADMIN_LOGIN_ID) {
    return res.status(403).json({
      error: 'Password is required for Admin login. Use the Admin Login tab.',
    });
  }

  const user = findOrCreateGoogleUser({
    email,
    name: payload.name,
    googleSub: payload.sub,
    picture: payload.picture || null,
  });

  if (user.role === 'admin') {
    return res.status(403).json({
      error: 'Password is required for Admin login. Use the Admin Login tab.',
    });
  }
  if (user.active === false) {
    return res.status(403).json({
      error: 'Your ScanFix account is inactive. Please contact the administrator.',
    });
  }

  const safeUser = sanitizeUser(user);
  const token = signToken(safeUser);
  setSessionCookie(res, token);
  return res.json({ user: safeUser, token });
});

// POST /api/auth/simple-login — Local dev-only Google account picker when GOOGLE_CLIENT_ID is unset
router.post('/simple-login', (req, res) => {
  if (IS_PRODUCTION || GOOGLE_CLIENT_ID) {
    return res.status(403).json({
      error: 'Use official Google Sign-In.',
    });
  }

  const cleanEmail = String(req.body?.email || '').trim().toLowerCase();
  const name = String(req.body?.name || '').trim();

  if (cleanEmail === ADMIN_LOGIN_ID) {
    return res.status(403).json({
      error: 'Password is required for Admin login. Use the Admin Login tab.',
    });
  }
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return res.status(400).json({ error: 'Please enter a valid Google email address.' });
  }

  const user = findOrCreateGoogleUser({ email: cleanEmail, name });
  if (user.role === 'admin') {
    return res.status(403).json({
      error: 'Password is required for Admin login. Use the Admin Login tab.',
    });
  }
  if (user.active === false) {
    return res.status(403).json({
      error: 'Your ScanFix account is inactive. Please contact the administrator.',
    });
  }

  const safeUser = sanitizeUser(user);
  const token = signToken(safeUser);
  setSessionCookie(res, token);
  return res.json({ user: safeUser, token });
});

// POST /api/auth/login — Admin compulsory ID + password login (bmn@123 / college@123)
router.post('/login', (req, res) => {
  const { email, password } = req.body || {};
  const identifier = String(email || '').trim().toLowerCase();
  const pass = String(password || '');

  if (!identifier || !pass) {
    return res.status(400).json({ error: 'Admin ID and password are required.' });
  }

  const db = readDb();
  let user = db.users.find((u) => u.email.toLowerCase() === identifier);

  if (identifier === ADMIN_LOGIN_ID && pass === ADMIN_LOGIN_PASSWORD) {
    if (!user) {
      updateDb((draft) => {
        user = {
          id: 'usr-admin-bmn',
          name: 'BMN College Admin',
          email: ADMIN_LOGIN_ID,
          passwordHash: hashPassword(ADMIN_LOGIN_PASSWORD),
          role: 'admin',
          subRole: 'admin',
          department: 'All',
          isSuperAdmin: true,
          active: true,
          createdAt: new Date().toISOString(),
        };
        draft.users.unshift(user);
        return draft;
      });
    }
    const token = signToken(user);
    setSessionCookie(res, token);
    return res.json({ user: sanitizeUser(user), token });
  }

  if (!user || !verifyPassword(pass, user.passwordHash)) {
    return res.status(401).json({ error: 'Invalid Admin ID or password.' });
  }

  const token = signToken(user);
  setSessionCookie(res, token);
  return res.json({ user: sanitizeUser(user), token });
});

// POST /api/auth/logout — Clear HTTP-only session cookie
router.post('/logout', (req, res) => {
  clearSessionCookie(res);
  return res.json({ ok: true, message: 'Signed out successfully.' });
});

router.get('/me', requireAuth, (req, res) => {
  return res.json({ user: req.user });
});

export default router;
