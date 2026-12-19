import { Router } from 'express';
import { CATEGORIES, DEPARTMENTS, FLOOR_LABELS } from '../config.js';
import { readDb } from '../db/store.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { checkSlaEscalations } from '../services/alerts.js';

const router = Router();

function formatMonthLabel(ym) {
  if (!ym || ym === 'all') return 'All Time';
  const [year, month] = ym.split('-');
  const date = new Date(Number(year), Number(month) - 1, 1);
  return date.toLocaleString('en-IN', { month: 'long', year: 'numeric' });
}

function csvCell(val) {
  const s = String(val ?? '').replace(/"/g, '""');
  return `"${s}"`;
}

function computeMonthlyReport(db, monthParam) {
  const allMonthsSet = new Set();
  for (const t of db.tickets) {
    if (t.createdAt) allMonthsSet.add(String(t.createdAt).slice(0, 7));
  }
  const availableMonths = [...allMonthsSet].sort().reverse();
  const selectedMonth =
    monthParam && (monthParam === 'all' || availableMonths.includes(monthParam))
      ? monthParam
      : availableMonths[0] || new Date().toISOString().slice(0, 7);

  const filtered =
    selectedMonth === 'all'
      ? db.tickets
      : db.tickets.filter((t) => String(t.createdAt).slice(0, 7) === selectedMonth);

  const now = Date.now();
  const resolved = filtered.filter((t) => t.status === 'Resolved');
  const pending = filtered.filter((t) => t.status !== 'Resolved');
  const overdue = pending.filter((t) => new Date(t.slaDueAt).getTime() <= now);
  const duplicatesMerged = filtered.reduce((s, t) => s + Number(t.duplicateCount || 0), 0);

  const byDepartment = DEPARTMENTS.map((dept) => {
    const dt = filtered.filter((t) => t.department === dept);
    return {
      department: dept,
      raised: dt.length,
      resolved: dt.filter((t) => t.status === 'Resolved').length,
      pending: dt.filter((t) => t.status !== 'Resolved').length,
    };
  });

  const byCategory = CATEGORIES.map((cat) => {
    const ct = filtered.filter((t) => t.category === cat);
    return {
      category: cat,
      raised: ct.length,
      resolved: ct.filter((t) => t.status === 'Resolved').length,
      pending: ct.filter((t) => t.status !== 'Resolved').length,
    };
  });

  const monthlyTrend = [...availableMonths]
    .sort()
    .map((ym) => {
      const mt = db.tickets.filter((t) => String(t.createdAt).slice(0, 7) === ym);
      return {
        month: ym,
        label: new Date(Number(ym.split('-')[0]), Number(ym.split('-')[1]) - 1, 1).toLocaleString(
          'en-IN',
          { month: 'short', year: '2-digit' }
        ),
        raised: mt.length,
        resolved: mt.filter((t) => t.status === 'Resolved').length,
      };
    });

  return {
    selectedMonth,
    monthLabel: formatMonthLabel(selectedMonth),
    availableMonths: availableMonths.map((ym) => ({ value: ym, label: formatMonthLabel(ym) })),
    summary: {
      totalRaised: filtered.length,
      resolved: resolved.length,
      pending: pending.length,
      overdue: overdue.length,
      duplicatesMerged,
      resolutionRate:
        filtered.length > 0 ? Math.round((resolved.length / filtered.length) * 100) : 100,
    },
    byDepartment,
    byCategory,
    monthlyTrend,
    tickets: filtered
      .map((t) => ({
        id: t.id,
        ticketCode: t.ticketCode,
        createdAt: t.createdAt,
        resolvedAt: t.resolvedAt,
        department: t.department,
        floor: t.floor,
        roomName: t.roomName,
        category: t.category,
        severity: t.severity,
        status: t.status,
        note: t.note,
        submittedVia: t.submittedVia || 'portal',
      }))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
  };
}

// GET /api/analytics/monthly-report — Admin ONLY: complaints raised/resolved per month
router.get('/monthly-report', requireAuth, requireAdmin, (req, res) => {
  const db = readDb();
  return res.json(computeMonthlyReport(db, req.query.month));
});

// GET /api/analytics/monthly-report/csv — Download CSV report
router.get('/monthly-report/csv', requireAuth, requireAdmin, (req, res) => {
  const db = readDb();
  const report = computeMonthlyReport(db, req.query.month);

  const header = [
    'Ticket Code',
    'Date Raised',
    'Floor',
    'Department',
    'Room / Facility',
    'Category',
    'Severity',
    'Status',
    'Source',
    'Description',
  ];

  const rows = report.tickets.map((t) => [
    t.ticketCode,
    new Date(t.createdAt).toLocaleDateString('en-IN'),
    t.floor,
    t.department,
    t.roomName,
    t.category,
    t.severity,
    t.status,
    t.submittedVia === 'qr_public' ? 'QR Scan' : 'Portal',
    t.note,
  ]);

  rows.push([]);
  rows.push([
    'SUMMARY',
    report.monthLabel,
    '',
    '',
    'Total Raised',
    report.summary.totalRaised,
    'Resolved',
    report.summary.resolved,
    'Pending',
    report.summary.pending,
  ]);

  const csv = '\uFEFF' + [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="ScanFix-Report-${report.selectedMonth}.csv"`
  );
  return res.send(csv);
});

// GET /api/analytics/heatmap — Admin Live Score & 9-Floor Heatmap
router.get('/heatmap', requireAuth, requireAdmin, (req, res) => {
  const db = readDb();
  const now = Date.now();
  const currentMonth = new Date().toISOString().slice(0, 7);

  const totalTickets = db.tickets.length;
  const openTickets = db.tickets.filter((t) => t.status !== 'Resolved');
  const resolvedTickets = db.tickets.filter((t) => t.status === 'Resolved');
  const overdueTickets = openTickets.filter((t) => new Date(t.slaDueAt).getTime() <= now);
  const duplicatesMerged = db.tickets.reduce((s, t) => s + Number(t.duplicateCount || 0), 0);
  const monthTickets = db.tickets.filter((t) => String(t.createdAt).slice(0, 7) === currentMonth);

  let avgTurnaroundHours = 0;
  if (resolvedTickets.length > 0) {
    avgTurnaroundHours = Number(
      (
        resolvedTickets.reduce(
          (s, t) =>
            s +
            Math.max(
              0.2,
              (new Date(t.resolvedAt || t.updatedAt) - new Date(t.createdAt)) / 3600000
            ),
          0
        ) / resolvedTickets.length
      ).toFixed(1)
    );
  }

  const liveScore =
    totalTickets > 0 ? Math.round((resolvedTickets.length / totalTickets) * 100) : 100;
  const scoreLabel =
    liveScore >= 75 ? 'Excellent' : liveScore >= 45 ? 'On Track' : 'Needs Attention';

  const floorOrder = [
    'All Floors (Lifts)',
    FLOOR_LABELS[1],
    FLOOR_LABELS[2],
    FLOOR_LABELS[3],
    FLOOR_LABELS[4],
    FLOOR_LABELS[5],
    FLOOR_LABELS[6],
    FLOOR_LABELS[7],
    FLOOR_LABELS[8],
    FLOOR_LABELS[9],
  ];

  const floorStats = floorOrder.map((floorLabel) => {
    const fRooms = db.rooms.filter((r) => r.floor === floorLabel);
    const fTickets = db.tickets.filter((t) => t.floor === floorLabel);
    const fOpen = fTickets.filter((t) => t.status !== 'Resolved');
    const fOverdue = fOpen.filter((t) => new Date(t.slaDueAt).getTime() <= now);
    return {
      floor: floorLabel,
      roomsCount: fRooms.length,
      openTickets: fOpen.length,
      overdueTickets: fOverdue.length,
      resolvedTickets: fTickets.filter((t) => t.status === 'Resolved').length,
    };
  });

  const roomHeatmap = db.rooms.map((room) => {
    const rt = db.tickets.filter((t) => t.roomId === room.id);
    const active = rt.filter((t) => t.status !== 'Resolved');
    const overdue = active.filter((t) => new Date(t.slaDueAt).getTime() <= now);
    let riskLevel = 'Healthy';
    if (overdue.length > 0) riskLevel = 'Critical';
    else if (active.length >= 2) riskLevel = 'Elevated';
    else if (active.length === 1) riskLevel = 'Watch';

    return {
      ...room,
      totalTickets: rt.length,
      openTickets: active.length,
      overdueTickets: overdue.length,
      riskLevel,
      recentTickets: rt.slice(0, 3).map((t) => ({
        id: t.id,
        ticketCode: t.ticketCode,
        category: t.category,
        status: t.status,
        note: t.note,
      })),
    };
  });

  return res.json({
    summary: {
      totalTickets,
      openTickets: openTickets.length,
      resolvedTickets: resolvedTickets.length,
      overdueTickets: overdueTickets.length,
      duplicatesMerged,
      avgTurnaroundHours,
      liveScore,
      scoreLabel,
      monthRaised: monthTickets.length,
      photoVerifiedRate:
        resolvedTickets.length > 0
          ? Math.round(
              (resolvedTickets.filter((t) => Boolean(t.afterPhotoUrl)).length /
                resolvedTickets.length) *
                100
            )
          : 100,
    },
    floorStats,
    roomHeatmap,
  });
});

// GET /api/analytics/notifications — Admin sees ALL; regular users see alerts for THEIR complaints
router.get('/notifications', requireAuth, (req, res) => {
  const db = readDb();
  if (req.user.role === 'admin') {
    return res.json({ notifications: db.notifications.slice(0, 40) });
  }
  const userEmail = String(req.user.email || '').toLowerCase();
  const userPhone = String(req.user.phone || '').replace(/\D/g, '').slice(-10);
  const userTicketIds = new Set(
    db.tickets
      .filter(
        (t) =>
          t.reporterId === req.user.id ||
          (userPhone &&
            t.reporterPhone &&
            String(t.reporterPhone).replace(/\D/g, '').slice(-10) === userPhone) ||
          (t.reporterEmail && t.reporterEmail.toLowerCase() === userEmail)
      )
      .map((t) => t.id)
  );
  const mine = db.notifications.filter(
    (n) =>
      (n.recipientEmail && n.recipientEmail.toLowerCase() === userEmail) ||
      (n.ticketId && userTicketIds.has(n.ticketId))
  );
  return res.json({ notifications: mine.slice(0, 30) });
});

router.post('/check-sla', requireAuth, requireAdmin, async (req, res) => {
  const escalated = await checkSlaEscalations();
  return res.json({
    escalatedCount: escalated.length,
    escalatedTickets: escalated.map((t) => t.ticketCode),
  });
});

export default router;
