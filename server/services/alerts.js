import { EMAIL_WEBHOOK_URL, WHATSAPP_WEBHOOK_URL } from '../config.js';
import { readDb, updateDb } from '../db/store.js';

function makeId(prefix = 'ntf') {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

async function dispatchExternalWebhook(url, payload) {
  if (!url) return 'Simulated (Local Webhook Log)';
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.ok ? 'Delivered (External Webhook)' : `Webhook HTTP ${res.status}`;
  } catch {
    return 'Queued (Webhook Unreachable)';
  }
}

export async function sendAlertNotification({
  ticket,
  eventType,
  title,
  message,
  recipient,
  recipientEmail = '',
  channels = ['WhatsApp', 'Email'],
}) {
  const created = [];
  for (const channel of channels) {
    const payload = {
      event: eventType,
      channel,
      ticketCode: ticket?.ticketCode || null,
      department: ticket?.department || null,
      room: ticket ? `${ticket.floor} · ${ticket.roomName}` : null,
      status: ticket?.status || null,
      severity: ticket?.severity || null,
      recipient,
      recipientEmail: recipientEmail || '',
      title,
      message,
      timestamp: new Date().toISOString(),
    };

    const webhookUrl = channel === 'WhatsApp' ? WHATSAPP_WEBHOOK_URL : EMAIL_WEBHOOK_URL;
    const deliveryNote = await dispatchExternalWebhook(webhookUrl, payload);

    created.push({
      id: makeId(channel === 'WhatsApp' ? 'wa' : 'em'),
      ticketId: ticket?.id || null,
      ticketCode: ticket?.ticketCode || null,
      department: ticket?.department || 'Shared',
      channel,
      recipient,
      recipientEmail: String(recipientEmail || '').toLowerCase(),
      eventType,
      title,
      message,
      status: deliveryNote.startsWith('Queued') ? 'Queued' : 'Delivered',
      deliveryNote,
      payload,
      createdAt: new Date().toISOString(),
    });
  }

  updateDb((db) => {
    db.notifications.unshift(...created);
    if (db.notifications.length > 200) {
      db.notifications = db.notifications.slice(0, 200);
    }
    return db;
  });

  return created;
}

export async function checkSlaEscalations() {
  const now = Date.now();
  const db = readDb();
  const newlyOverdue = db.tickets.filter(
    (t) =>
      t.status !== 'Resolved' &&
      !t.escalated &&
      new Date(t.slaDueAt).getTime() <= now
  );

  if (newlyOverdue.length === 0) return [];

  const escalatedTickets = [];
  updateDb((draft) => {
    for (const target of newlyOverdue) {
      const ticket = draft.tickets.find((t) => t.id === target.id);
      if (!ticket || ticket.escalated || ticket.status === 'Resolved') continue;
      ticket.escalated = true;
      ticket.escalatedAt = new Date().toISOString();
      ticket.updatedAt = ticket.escalatedAt;
      draft.auditLogs.unshift({
        id: makeId('aud'),
        ticketId: ticket.id,
        action: 'SLA_ESCALATED',
        actorName: 'ScanFix SLA Cron',
        actorRole: 'system',
        details: `Ticket breached ${ticket.slaHours}h SLA target. Escalated to ${ticket.department} HOD & Principal.`,
        createdAt: ticket.escalatedAt,
      });
      escalatedTickets.push({ ...ticket });
    }
    return draft;
  });

  for (const ticket of escalatedTickets) {
    const hod = db.users.find(
      (u) => u.role === 'admin' && !u.isSuperAdmin && u.department === ticket.department
    );
    const recipients = [
      hod?.email,
      'principal@bmncollege.edu.in',
    ]
      .filter(Boolean)
      .join(' · ');

    await sendAlertNotification({
      ticket,
      eventType: 'SLA_OVERDUE_ESCALATION',
      title: `SLA Breached: ${ticket.ticketCode} (${ticket.department})`,
      message: `${ticket.category} issue in ${ticket.roomName} exceeded its ${ticket.slaHours}h SLA. Escalated to ${hod ? `${ticket.department} HOD & ` : ''}Principal.`,
      recipient: recipients,
      channels: ['WhatsApp', 'Email'],
    });
  }

  return escalatedTickets;
}

let cronHandle = null;
export function startSlaCron() {
  if (cronHandle) return;
  cronHandle = setInterval(() => {
    checkSlaEscalations().catch((err) => {
      console.error('[slaCron] error:', err.message);
    });
  }, 30000);
  if (cronHandle.unref) cronHandle.unref();
}
