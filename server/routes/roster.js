import { Router } from 'express';
import { ACADEMIC_DEPARTMENTS, ALLOWED_EMAIL_DOMAIN } from '../config.js';
import { readDb, updateDb } from '../db/store.js';
import { isScopedHod, requireAdmin, requireAuth } from '../middleware/auth.js';

const router = Router();

function makeId(prefix = 'ros') {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

// GET /api/roster — Dept HOD sees ONLY their department; Principal sees all
router.get('/', requireAuth, requireAdmin, (req, res) => {
  const db = readDb();
  const { department, status, search } = req.query;

  let list = [...(db.roster || [])];

  if (isScopedHod(req.user)) {
    list = list.filter((r) => r.department === req.user.department);
  } else if (department && department !== 'All') {
    list = list.filter((r) => r.department === department);
  }

  if (status && status !== 'All') {
    list = list.filter((r) => r.status === status);
  }

  if (search) {
    const q = String(search).toLowerCase().trim();
    list = list.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.rollNo.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        r.program.toLowerCase().includes(q)
    );
  }

  list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  return res.json({
    roster: list,
    scopedDepartment: isScopedHod(req.user) ? req.user.department : 'All',
  });
});

// POST /api/roster — Add a newly admitted student/teacher to the verified PRN roster
router.post('/', requireAuth, requireAdmin, (req, res) => {
  const { rollNo, name, email, department, program, memberType = 'student', year = '2026–27' } =
    req.body || {};

  const cleanRoll = String(rollNo || '').trim().toUpperCase();
  const cleanName = String(name || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const targetDept = isScopedHod(req.user)
    ? req.user.department
    : String(department || '').trim();

  if (!cleanRoll || !cleanName || !cleanEmail || !targetDept) {
    return res.status(400).json({
      error: 'Roll No/PRN, Full Name, College Email, and Department are required.',
    });
  }

  if (!ACADEMIC_DEPARTMENTS.includes(targetDept)) {
    return res.status(400).json({ error: 'Invalid department selected.' });
  }

  if (!cleanEmail.endsWith(`@${ALLOWED_EMAIL_DOMAIN}`)) {
    return res.status(400).json({
      error: `Email must end with official college domain @${ALLOWED_EMAIL_DOMAIN}.`,
    });
  }

  const db = readDb();
  if ((db.roster || []).some((r) => r.rollNo.toUpperCase() === cleanRoll)) {
    return res.status(409).json({ error: `PRN / Roll No "${cleanRoll}" already exists.` });
  }
  if ((db.roster || []).some((r) => r.email.toLowerCase() === cleanEmail)) {
    return res.status(409).json({ error: `Email "${cleanEmail}" is already in the roster.` });
  }

  let entry = null;
  updateDb((draft) => {
    draft.roster = draft.roster || [];
    entry = {
      id: makeId('ros'),
      rollNo: cleanRoll,
      name: cleanName,
      email: cleanEmail,
      department: targetDept,
      program: String(program || '').trim() || targetDept,
      memberType: memberType === 'teacher' ? 'teacher' : 'student',
      year: String(year || '2026–27').trim(),
      status: 'Active',
      addedBy: req.user.name,
      createdAt: new Date().toISOString(),
    };
    draft.roster.unshift(entry);
    return draft;
  });

  return res.status(201).json({ entry });
});

// POST /api/roster/bulk — CSV bulk import (rollNo,name,email,department,program)
router.post('/bulk', requireAuth, requireAdmin, (req, res) => {
  const { csvText } = req.body || {};
  const lines = String(csvText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return res.status(400).json({ error: 'Paste at least one CSV row.' });
  }

  const added = [];
  const skipped = [];

  updateDb((draft) => {
    draft.roster = draft.roster || [];
    for (const line of lines) {
      const cols = line.split(',').map((c) => c.trim());
      if (cols[0]?.toLowerCase() === 'rollno' || cols[0]?.toLowerCase() === 'prn') continue;
      const [rollNo, name, email, deptCol, programCol] = cols;
      const cleanRoll = (rollNo || '').toUpperCase();
      const cleanEmail = (email || '').toLowerCase();
      const targetDept = isScopedHod(req.user)
        ? req.user.department
        : deptCol || '';

      if (
        !cleanRoll ||
        !name ||
        !cleanEmail.endsWith(`@${ALLOWED_EMAIL_DOMAIN}`) ||
        !ACADEMIC_DEPARTMENTS.includes(targetDept)
      ) {
        skipped.push({ line, reason: 'Invalid format, email domain, or department' });
        continue;
      }

      const exists = draft.roster.some(
        (r) => r.rollNo.toUpperCase() === cleanRoll || r.email.toLowerCase() === cleanEmail
      );
      if (exists) {
        skipped.push({ line, reason: 'Already exists in roster' });
        continue;
      }

      const entry = {
        id: makeId('ros'),
        rollNo: cleanRoll,
        name,
        email: cleanEmail,
        department: targetDept,
        program: programCol || targetDept,
        memberType: 'student',
        year: '2026–27',
        status: 'Active',
        addedBy: req.user.name,
        createdAt: new Date().toISOString(),
      };
      draft.roster.unshift(entry);
      added.push(entry);
    }
    return draft;
  });

  return res.json({ addedCount: added.length, skippedCount: skipped.length, added, skipped });
});

// PATCH /api/roster/:id — Activate or deactivate (revokes JWT immediately!)
router.patch('/:id', requireAuth, requireAdmin, (req, res) => {
  const { status } = req.body || {};
  if (!['Active', 'Inactive'].includes(status)) {
    return res.status(400).json({ error: 'Status must be Active or Inactive.' });
  }

  const db = readDb();
  const existing = (db.roster || []).find((r) => r.id === req.params.id);
  if (!existing) {
    return res.status(404).json({ error: 'Roster record not found.' });
  }

  if (isScopedHod(req.user) && existing.department !== req.user.department) {
    return res.status(403).json({
      error: `Forbidden: you can only manage students in the ${req.user.department} department.`,
    });
  }

  let updated = null;
  updateDb((draft) => {
    const entry = draft.roster.find((r) => r.id === req.params.id);
    if (!entry) return draft;
    const linkedUser = draft.users.find(
      (u) => u.email.toLowerCase() === entry.email.toLowerCase()
    );
    if (status === 'Inactive') {
      entry.status = 'Inactive';
      if (linkedUser) linkedUser.active = false;
    } else {
      entry.status = linkedUser ? 'Registered' : 'Active';
      if (linkedUser) linkedUser.active = true;
    }
    updated = { ...entry };
    return draft;
  });

  return res.json({ entry: updated });
});

export default router;
