import { Router } from 'express';
import multer from 'multer';
import { SLA_HOURS_BY_SEVERITY, TEAM_LABELS } from '../config.js';
import { readDb, updateDb } from '../db/store.js';
import { optionalAuth, requireAdmin, requireAuth } from '../middleware/auth.js';
import { findDuplicateTicket, runAiTriage } from '../services/aiTriage.js';
import { saveUploadedPhoto } from '../services/media.js';
import { sendAlertNotification } from '../services/alerts.js';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
});

function makeId(prefix = 'id') {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function generateTicketCode(existingTickets) {
  let maxNum = 3047;
  for (const t of existingTickets) {
    const match = String(t.ticketCode || '').match(/(\d+)$/);
    if (match) maxNum = Math.max(maxNum, Number(match[1]));
  }
  return `SFX-${maxNum + 1}`;
}

function decorateTicket(ticket) {
  const now = Date.now();
  const dueMs = new Date(ticket.slaDueAt).getTime();
  const remainingMs = dueMs - now;
  const isOverdue = ticket.status !== 'Resolved' && remainingMs <= 0;
  return {
    ...ticket,
    isOverdue,
    remainingMinutes: Math.round(remainingMs / 60000),
  };
}

function normalizePhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  return digits;
}

// Shared ticket creation pipeline for BOTH public no-login QR scans and logged-in users
async function handleCreateTicket({ req, res, isPublic }) {
  try {
    const { qrCodeId, roomId, note, reporterName, reporterEmail, reporterPhone } = req.body || {};
    const trimmedNote = String(note || '').trim();
    if (!trimmedNote) {
      return res.status(400).json({ error: 'Please describe the issue briefly.' });
    }

    const db = readDb();
    const room = db.rooms.find(
      (r) =>
        (qrCodeId && r.qrCodeId.toUpperCase() === String(qrCodeId).trim().toUpperCase()) ||
        (roomId && r.id === roomId)
    );
    if (!room) {
      return res.status(400).json({ error: 'Please scan a valid room QR code or select a room.' });
    }

    const aiTriage = await runAiTriage({ note: trimmedNote, room, file: req.file });
    if (aiTriage.isSpam) {
      return res.status(422).json({
        spamBlocked: true,
        error: aiTriage.spamReason || 'Report flagged as spam by AI triage.',
        aiTriage,
      });
    }

    const actorId = req.user?.id || null;
    const actorName =
      req.user?.name || String(reporterName || '').trim() || 'Anonymous QR Scan';
    const actorEmail = (
      req.user?.email ||
      String(reporterEmail || '').trim()
    ).toLowerCase();
    const actorPhone = normalizePhone(req.user?.phone || reporterPhone || '');

    const duplicateMatch = findDuplicateTicket({
      existingTickets: db.tickets,
      roomId: room.id,
      category: aiTriage.category,
      note: trimmedNote,
      detectedAssets: aiTriage.detectedAssets,
    });

    if (duplicateMatch) {
      let mergedTicket = null;
      const nowIso = new Date().toISOString();

      updateDb((draft) => {
        const target = draft.tickets.find((t) => t.id === duplicateMatch.ticket.id);
        if (!target) return draft;
        target.duplicateCount = (target.duplicateCount || 0) + 1;
        target.duplicates = target.duplicates || [];
        target.duplicates.unshift({
          reporterName: actorName,
          note: trimmedNote,
          mergedAt: nowIso,
          similarity: duplicateMatch.similarity,
        });
        target.upvotedBy = target.upvotedBy || [];
        if (actorId && !target.upvotedBy.includes(actorId)) {
          target.upvotedBy.push(actorId);
          target.upvotes = (target.upvotes || 1) + 1;
        } else if (!actorId) {
          target.upvotes = (target.upvotes || 1) + 1;
        }
        target.updatedAt = nowIso;
        draft.auditLogs.unshift({
          id: makeId('aud'),
          ticketId: target.id,
          action: 'DUPLICATE_MERGED',
          actorName: 'ScanFix AI Deduplication',
          actorRole: 'system',
          details: `Merged duplicate ${isPublic ? 'QR ' : ''}report from ${actorName} into ${target.ticketCode}.`,
          createdAt: nowIso,
        });
        mergedTicket = decorateTicket(target);
        return draft;
      });

      await sendAlertNotification({
        ticket: mergedTicket,
        eventType: 'DUPLICATE_CLUSTERED',
        title: `Duplicate Merged: ${mergedTicket.ticketCode} (${room.department})`,
        message: `${actorName}'s report in ${room.roomName} merged into active ticket ${mergedTicket.ticketCode}.`,
        recipient: 'BMN College Admin (bmn@123)',
        channels: ['WhatsApp'],
      });

      return res.status(200).json({
        duplicateMerged: true,
        similarity: duplicateMatch.similarity,
        mergeReason: duplicateMatch.reason,
        ticket: {
          id: mergedTicket.id,
          ticketCode: mergedTicket.ticketCode,
          roomName: mergedTicket.roomName,
          department: mergedTicket.department,
          category: mergedTicket.category,
          severity: mergedTicket.severity,
          status: mergedTicket.status,
          slaHours: mergedTicket.slaHours,
          duplicateCount: mergedTicket.duplicateCount,
        },
        aiTriage,
      });
    }

    let beforePhoto = null;
    if (req.file) {
      beforePhoto = await saveUploadedPhoto(req.file, 'before');
    }

    const slaHours = SLA_HOURS_BY_SEVERITY[aiTriage.severity] || 24;
    const now = Date.now();
    const nowIso = new Date(now).toISOString();
    const slaDueAt = new Date(now + slaHours * 3600 * 1000).toISOString();

    let createdTicket = null;
    updateDb((draft) => {
      const ticketCode = generateTicketCode(draft.tickets);
      const newTicket = {
        id: makeId('tkt'),
        ticketCode,
        roomId: room.id,
        qrCodeId: room.qrCodeId,
        block: room.block,
        floor: room.floor,
        department: room.department || 'Shared',
        roomName: room.roomName,
        reporterId: actorId,
        reporterName: actorName,
        reporterEmail: actorEmail,
        reporterPhone: actorPhone,
        submittedVia: isPublic ? 'qr_public' : 'portal',
        note: trimmedNote,
        category: aiTriage.category,
        severity: aiTriage.severity,
        status: 'Reported',
        assignedTeam: TEAM_LABELS[aiTriage.category] || 'General Maintenance',
        assignedStaffName: `${aiTriage.category} Team`,
        beforePhotoUrl: beforePhoto?.url || null,
        afterPhotoUrl: null,
        closureNote: null,
        aiTriage,
        slaHours,
        slaDueAt,
        escalated: false,
        escalatedAt: null,
        upvotes: 1,
        upvotedBy: actorId ? [actorId] : [],
        duplicateCount: 0,
        duplicates: [],
        createdAt: nowIso,
        assignedAt: null,
        resolvedAt: null,
        updatedAt: nowIso,
      };
      draft.tickets.unshift(newTicket);
      draft.auditLogs.unshift({
        id: makeId('aud'),
        ticketId: newTicket.id,
        action: 'TICKET_CREATED',
        actorName,
        actorRole: isPublic ? 'public_qr' : req.user?.role || 'user',
        details: `${isPublic ? 'No-login QR scan' : 'Logged-in report'} in ${room.department} · ${room.floor} · ${room.roomName}.`,
        createdAt: nowIso,
      });
      createdTicket = decorateTicket(newTicket);
      return draft;
    });

    await sendAlertNotification({
      ticket: createdTicket,
      eventType: 'SMART_DISPATCH',
      title: `New ${createdTicket.severity} Ticket: ${createdTicket.ticketCode} (${room.department})`,
      message: `${createdTicket.category} issue in ${room.roomName} submitted via ${
        isPublic ? 'QR scan' : 'portal'
      }.`,
      recipient: 'BMN College Admin (bmn@123)',
      recipientEmail: actorEmail || 'bmn@123',
      channels: ['WhatsApp', 'Email'],
    });

    return res.status(201).json({
      duplicateMerged: false,
      ticket: createdTicket,
      aiTriage,
    });
  } catch (err) {
    console.error('[tickets create] error:', err);
    return res.status(500).json({ error: 'Failed to submit complaint.' });
  }
}

// POST /api/tickets/public — NO LOGIN REQUIRED when scanning room QR code!
router.post('/public', optionalAuth, upload.single('photo'), (req, res) =>
  handleCreateTicket({ req, res, isPublic: true })
);

// POST /api/tickets — Logged-in user complaint submission
router.post('/', requireAuth, upload.single('photo'), (req, res) =>
  handleCreateTicket({ req, res, isPublic: false })
);

// GET /api/tickets — Admin sees ALL; Student/Staff/Teacher ONLY sees their own complaints (no admin cost leakage!)
router.get('/', requireAuth, (req, res) => {
  const { status, category, department, month, overdue, search } = req.query;
  const db = readDb();

  let list = db.tickets.map(decorateTicket);

  if (req.user.role !== 'admin') {
    const userEmail = String(req.user.email || '').toLowerCase();
    const userPhone = normalizePhone(req.user.phone || '');
    list = list
      .filter(
        (t) =>
          t.reporterId === req.user.id ||
          (userPhone && t.reporterPhone && normalizePhone(t.reporterPhone) === userPhone) ||
          (t.reporterEmail && t.reporterEmail.toLowerCase() === userEmail) ||
          (t.upvotedBy || []).includes(req.user.id)
      )
      .map(({ repairCost, vendorName, expenseNote, ...safe }) => safe);
  }

  if (status && status !== 'All') list = list.filter((t) => t.status === status);
  if (category && category !== 'All') list = list.filter((t) => t.category === category);
  if (department && department !== 'All') list = list.filter((t) => t.department === department);
  if (month && month !== 'All') {
    list = list.filter((t) => String(t.createdAt).slice(0, 7) === month);
  }
  if (overdue === 'true') list = list.filter((t) => t.isOverdue);
  if (search) {
    const q = String(search).toLowerCase().trim();
    list = list.filter(
      (t) =>
        t.ticketCode.toLowerCase().includes(q) ||
        t.roomName.toLowerCase().includes(q) ||
        t.note.toLowerCase().includes(q) ||
        t.department.toLowerCase().includes(q)
    );
  }

  list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return res.json({ tickets: list });
});

// GET /api/tickets/:id — Admin sees all; regular users only see their own
router.get('/:id', requireAuth, (req, res) => {
  const db = readDb();
  const ticket = db.tickets.find((t) => t.id === req.params.id);
  if (!ticket) return res.status(404).json({ error: 'Complaint not found.' });

  const userPhone = normalizePhone(req.user.phone || '');
  const isOwner =
    ticket.reporterId === req.user.id ||
    (userPhone && ticket.reporterPhone && normalizePhone(ticket.reporterPhone) === userPhone) ||
    (ticket.reporterEmail && ticket.reporterEmail.toLowerCase() === req.user.email.toLowerCase()) ||
    (ticket.upvotedBy || []).includes(req.user.id);

  if (req.user.role !== 'admin' && !isOwner) {
    return res.status(403).json({ error: 'You can only track your own complaints.' });
  }

  const auditLogs = db.auditLogs
    .filter((a) => a.ticketId === ticket.id)
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  const alerts = db.notifications
    .filter((n) => n.ticketId === ticket.id)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  let payload = decorateTicket(ticket);
  if (req.user.role !== 'admin') {
    const { repairCost, vendorName, expenseNote, ...safe } = payload;
    payload = safe;
  }

  return res.json({ ticket: payload, auditLogs, alerts });
});

// PATCH /api/tickets/:id/status — ADMIN ONLY! Mandatory After proof photo to resolve
router.patch(
  '/:id/status',
  requireAuth,
  requireAdmin,
  upload.single('afterPhoto'),
  async (req, res) => {
    try {
      const { status, closureNote, assignedStaffName } = req.body || {};
      const validStatuses = ['Reported', 'Assigned', 'Resolved'];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({ error: 'Invalid status value.' });
      }

      const db = readDb();
      const existing = db.tickets.find((t) => t.id === req.params.id);
      if (!existing) return res.status(404).json({ error: 'Complaint not found.' });

      if (status === 'Resolved' && !req.file && !existing.afterPhotoUrl) {
        return res.status(400).json({
          error:
            'Please attach a repair ("After") proof photo before marking this complaint as Resolved.',
        });
      }

      let afterPhoto = null;
      if (req.file) {
        afterPhoto = await saveUploadedPhoto(req.file, 'after');
      }

      const nowIso = new Date().toISOString();
      let updatedTicket = null;

      updateDb((draft) => {
        const ticket = draft.tickets.find((t) => t.id === req.params.id);
        if (!ticket) return draft;
        const prevStatus = ticket.status;
        ticket.status = status;
        ticket.updatedAt = nowIso;

        if (assignedStaffName) {
          ticket.assignedStaffName = String(assignedStaffName).trim();
        }
        if (status === 'Assigned' && !ticket.assignedAt) {
          ticket.assignedAt = nowIso;
        }
        if (status === 'Resolved') {
          ticket.resolvedAt = nowIso;
          if (afterPhoto?.url) ticket.afterPhotoUrl = afterPhoto.url;
          ticket.closureNote =
            String(closureNote || '').trim() ||
            'Repair completed and verified with After proof photo.';
          ticket.escalated = false;
        }

        draft.auditLogs.unshift({
          id: makeId('aud'),
          ticketId: ticket.id,
          action: status === 'Resolved' ? 'VERIFIED_CLOSURE' : 'STATUS_UPDATED',
          actorName: req.user.name,
          actorRole: 'admin',
          details:
            status === 'Resolved'
              ? `Closed (${prevStatus} → Resolved) with verified After proof photo.`
              : `Status updated ${prevStatus} → ${status}.`,
          createdAt: nowIso,
        });

        updatedTicket = decorateTicket(ticket);
        return draft;
      });

      await sendAlertNotification({
        ticket: updatedTicket,
        eventType: status === 'Resolved' ? 'TICKET_RESOLVED' : 'STATUS_CHANGED',
        title:
          status === 'Resolved'
            ? `Resolved: ${updatedTicket.ticketCode} (${updatedTicket.roomName})`
            : `In Progress: ${updatedTicket.ticketCode}`,
        message:
          status === 'Resolved'
            ? `Your complaint in ${updatedTicket.roomName} is resolved with proof photo.`
            : `Admin updated your complaint status to Assigned.`,
        recipient: updatedTicket.reporterEmail || updatedTicket.reporterName,
        recipientEmail: updatedTicket.reporterEmail || '',
        channels: ['WhatsApp', 'Email'],
      });

      return res.json({ ticket: updatedTicket });
    } catch (err) {
      console.error('[tickets PATCH] error:', err);
      return res.status(500).json({ error: 'Failed to update complaint.' });
    }
  }
);

export default router;
