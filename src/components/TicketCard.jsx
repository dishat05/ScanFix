import React from 'react';
import {
  MapPin,
  Users,
  CheckCircle2,
  Camera,
  UserCheck,
  ShieldAlert,
  ChevronRight,
} from 'lucide-react';
import {
  CATEGORY_STYLES,
  SEVERITY_STYLES,
  STATUS_STYLES,
  formatRelativeTime,
} from '../utils/format';
import SlaTimer from './SlaTimer';
import StatusTimeline from './StatusTimeline';

export default function TicketCard({
  ticket,
  user,
  mode = 'student',
  onOpenDetail,
  onAcceptTicket,
  onOpenProofModal,
}) {
  const isAdmin = user?.role === 'admin' && mode === 'admin';

  return (
    <article
      className={`group rounded-2xl border bg-white p-4 shadow-xs transition-all hover:shadow-md ${
        ticket.isOverdue && ticket.status !== 'Resolved'
          ? 'border-rose-300 ring-1 ring-rose-100'
          : 'border-slate-200 hover:border-slate-300'
      }`}
    >
      <div className="flex gap-3.5">
        <button
          type="button"
          onClick={() => onOpenDetail(ticket.id)}
          className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 cursor-pointer"
        >
          {ticket.beforePhotoUrl ? (
            <img
              src={ticket.beforePhotoUrl}
              alt={ticket.note}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-[10px] font-medium text-slate-400">
              No Photo
            </div>
          )}
          {ticket.afterPhotoUrl && (
            <span className="absolute bottom-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-white shadow">
              <CheckCircle2 className="h-3.5 w-3.5" />
            </span>
          )}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-xs font-bold text-slate-900">
                {ticket.ticketCode}
              </span>
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                  CATEGORY_STYLES[ticket.category]
                }`}
              >
                {ticket.category}
              </span>
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                  SEVERITY_STYLES[ticket.severity]
                }`}
              >
                {ticket.severity}
              </span>
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                  STATUS_STYLES[ticket.status]
                }`}
              >
                {ticket.status}
              </span>
              {ticket.escalated && ticket.status !== 'Resolved' && (
                <span className="inline-flex items-center gap-0.5 rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  <ShieldAlert className="h-2.5 w-2.5" />
                  Escalated
                </span>
              )}
            </div>
            <SlaTimer slaDueAt={ticket.slaDueAt} status={ticket.status} compact />
          </div>

          <button
            type="button"
            onClick={() => onOpenDetail(ticket.id)}
            className="mt-1.5 block text-left w-full cursor-pointer"
          >
            <p className="line-clamp-2 text-sm font-semibold text-slate-900 group-hover:text-blue-700 transition-colors">
              {ticket.note}
            </p>
          </button>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1 font-medium text-slate-700">
              <MapPin className="h-3 w-3 text-blue-600" />
              {ticket.floor} · {ticket.roomName}
            </span>
            <span className="rounded bg-slate-100 border border-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
              {ticket.department}
            </span>
            <span>{formatRelativeTime(ticket.createdAt)}</span>
            {ticket.duplicateCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                <Users className="h-3 w-3" />
                {ticket.duplicateCount} merged
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Status timeline for students tracking progress */}
      {!isAdmin && (
        <div className="mt-3 pt-2.5 border-t border-slate-100">
          <StatusTimeline status={ticket.status} compact />
        </div>
      )}

      <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenDetail(ticket.id)}
            className="inline-flex items-center gap-0.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            {isAdmin ? 'View Details' : 'Track Progress & Proof'}
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {isAdmin && ticket.status !== 'Resolved' && (
          <div className="flex items-center gap-1.5">
            {ticket.status === 'Reported' && onAcceptTicket && (
              <button
                type="button"
                onClick={() => onAcceptTicket(ticket)}
                className="inline-flex items-center gap-1 rounded-lg bg-blue-950 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-900 cursor-pointer"
              >
                <UserCheck className="h-3.5 w-3.5" />
                Assign
              </button>
            )}
            {onOpenProofModal && (
              <button
                type="button"
                onClick={() => onOpenProofModal(ticket)}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
              >
                <Camera className="h-3.5 w-3.5" />
                Proof &amp; Resolve
              </button>
            )}
          </div>
        )}

        {ticket.status === 'Resolved' && (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Resolved
          </span>
        )}
      </div>
    </article>
  );
}
