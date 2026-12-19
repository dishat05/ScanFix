import { Router } from 'express';
import { readDb } from '../db/store.js';

const router = Router();

router.get('/', (req, res) => {
  const db = readDb();
  const activeCountByRoom = {};
  for (const t of db.tickets) {
    if (t.status !== 'Resolved') {
      activeCountByRoom[t.roomId] = (activeCountByRoom[t.roomId] || 0) + 1;
    }
  }

  const rooms = db.rooms.map((r) => ({
    ...r,
    openTickets: activeCountByRoom[r.id] || 0,
  }));

  return res.json({ rooms });
});

router.get('/:qrCodeId', (req, res) => {
  const raw = String(req.params.qrCodeId || '').trim();
  const normalized = raw.toUpperCase();
  const db = readDb();

  const room = db.rooms.find(
    (r) =>
      r.qrCodeId.toUpperCase() === normalized ||
      r.roomNumber.toUpperCase() === normalized ||
      r.id.toUpperCase() === normalized
  );

  if (!room) {
    return res.status(404).json({
      error: `Room QR code "${raw}" was not found in the campus registry.`,
    });
  }

  const activeTickets = db.tickets
    .filter((t) => t.roomId === room.id && t.status !== 'Resolved')
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  return res.json({ room, activeTickets });
});

export default router;
