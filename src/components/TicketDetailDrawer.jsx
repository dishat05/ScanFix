import React, { useEffect, useState } from 'react';
import {
  X,
  Sparkles,
  MapPin,
  Users,
  ThumbsUp,
  History,
  MessageSquare,
  Mail,
  CheckCircle2,
  Camera,
  UserCheck,
  ShieldAlert,
} from 'lucide-react';
import { api } from '../api';
import {
  CATEGORY_STYLES,
  SEVERITY_STYLES,
  STATUS_STYLES,
  formatDateTime,
  formatRelativeTime,
} from '../utils/format';
import SlaTimer from './SlaTimer';
import StatusTimeline from './StatusTimeline';

export default function TicketDetailDrawer({
  ticketId,
  user,
  onClose,
  onUpvote,
  onAcceptTicket,
  onOpenProofModal,
}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!ticketId) {
      setData(null);
      return;
    }
    let mounted = true;
    setLoading(true);
    api
      .getTicketDetail(ticketId)
      .then((res) => {
        if (mounted) setData(res);
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [ticketId]);

  if (!ticketId) return null;

  const ticket = data?.ticket;
  const isAdmin = user?.role === 'admin';

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-sm">
      <div className="flex-1" onClick={onClose} />
      <aside className="animate-slide-in flex h-full w-full max-w-xl flex-col bg-white shadow-2xl border-l border-slate-200 overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm font-bold text-slate-900">
                {ticket?.ticketCode || 'Loading...'}
              </span>
              {ticket && (
                <span
                  className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                    STATUS_STYLES[ticket.status]
                  }`}
                >
                  {ticket.status}
                </span>
              )}
              {ticket?.escalated && ticket.status !== 'Resolved' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
                  <ShieldAlert className="h-3 w-3" />
                  ESCALATED
                </span>
              )}
            </div>
            {ticket && (
              <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                <MapPin className="h-3.5 w-3.5 text-blue-600" />
                {ticket.department} · {ticket.floor} · {ticket.roomName} ({ticket.qrCodeId})
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {loading || !ticket ? (
            <div className="space-y-3 py-8">
              <div className="h-6 w-2/3 rounded bg-slate-100 animate-pulse" />
              <div className="h-44 w-full rounded-xl bg-slate-100 animate-pulse" />
              <div className="h-24 w-full rounded-xl bg-slate-100 animate-pulse" />
            </div>
          ) : (
            <>
              {/* Badges + SLA */}
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                    CATEGORY_STYLES[ticket.category]
                  }`}
                >
                  {ticket.category}
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                    SEVERITY_STYLES[ticket.severity]
                  }`}
                >
                  {ticket.severity} Priority
                </span>
                <SlaTimer slaDueAt={ticket.slaDueAt} status={ticket.status} />
              </div>

              {/* Complaint Description */}
              <div>
                <h3 className="text-sm font-bold text-slate-900 leading-snug">{ticket.note}</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Reported by <span className="font-medium text-slate-700">{ticket.reporterName}</span>{' '}
                  · {formatRelativeTime(ticket.createdAt)} · Assigned to{' '}
                  <span className="font-medium text-slate-700">{ticket.assignedStaffName}</span> (
                  {ticket.assignedTeam})
                </p>
              </div>

              {/* Lifecycle Timeline */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                <StatusTimeline
                  status={ticket.status}
                  createdAt={ticket.createdAt}
                  assignedAt={ticket.assignedAt}
                  resolvedAt={ticket.resolvedAt}
                />
              </div>

              {/* Before / After Proof Photos */}
              <div>
                <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
                  Visual Proof Verification
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                    {ticket.beforePhotoUrl ? (
                      <img
                        src={ticket.beforePhotoUrl}
                        alt="Before fault"
                        className="h-44 w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-44 items-center justify-center text-xs text-slate-400">
                        No Before photo attached
                      </div>
                    )}
                    <div className="border-t border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-600">
                      Before · Reported Issue
                    </div>
                  </div>

                  <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                    {ticket.afterPhotoUrl ? (
                      <img
                        src={ticket.afterPhotoUrl}
                        alt="After repair proof"
                        className="h-44 w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-44 flex-col items-center justify-center gap-1.5 px-4 text-center text-xs text-slate-400">
                        <Camera className="h-6 w-6 text-slate-300" />
                        <span>Awaiting mandatory After repair proof photo</span>
                      </div>
                    )}
                    <div
                      className={`border-t px-3 py-1.5 text-[11px] font-semibold flex items-center gap-1 ${
                        ticket.afterPhotoUrl
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-slate-200 bg-white text-slate-500'
                      }`}
                    >
                      {ticket.afterPhotoUrl && <CheckCircle2 className="h-3.5 w-3.5" />}
                      After · Repair Proof
                    </div>
                  </div>
                </div>
                {ticket.closureNote && (
                  <p className="mt-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                    <strong>Resolution Note:</strong> {ticket.closureNote}
                  </p>
                )}
              </div>

              {/* AI Triage Metadata */}
              {ticket.aiTriage && (
                <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-4 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-800">
                      <Sparkles className="h-3.5 w-3.5" />
                      AI Triage Analysis
                    </span>
                    <span className="rounded-full bg-white border border-teal-200 px-2 py-0.5 text-[10px] font-semibold text-teal-700">
                      {Math.round((ticket.aiTriage.confidence || 0.9) * 100)}% confidence
                    </span>
                  </div>
                  <p className="text-xs text-slate-700">{ticket.aiTriage.summary}</p>
                  {ticket.aiTriage.imageDescription && (
                    <p className="text-[11px] text-slate-600">
                      <strong>Photo analysis:</strong> {ticket.aiTriage.imageDescription}
                    </p>
                  )}
                  {ticket.aiTriage.detectedObjects?.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {ticket.aiTriage.detectedObjects.map((obj, idx) => (
                        <span
                          key={idx}
                          className="rounded-full border border-teal-200 bg-white px-2 py-0.5 text-[10px] font-medium text-teal-700"
                        >
                          {obj}
                        </span>
                      ))}
                    </div>
                  )}
                  <p className="text-[11px] text-teal-800">
                    <strong>Engine:</strong> {ticket.aiTriage.provider}
                  </p>
                  {ticket.aiTriage.recommendedAction && (
                    <p className="text-[11px] text-slate-600">
                      <strong>Action:</strong> {ticket.aiTriage.recommendedAction}
                    </p>
                  )}
                </div>
              )}

              {/* Duplicate Clustering */}
              {ticket.duplicateCount > 0 && (
                <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4">
                  <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-indigo-800">
                    <Users className="h-4 w-4" />
                    {ticket.duplicateCount} Duplicate Report{ticket.duplicateCount > 1 ? 's' : ''}{' '}
                    Clustered into This Priority Ticket
                  </div>
                  <div className="space-y-2">
                    {ticket.duplicates.map((d, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-indigo-100 bg-white px-3 py-2 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-slate-800">{d.reporterName}</span>
                          <span className="text-[10px] font-medium text-indigo-600">
                            {Math.round((d.similarity || 0.85) * 100)}% match ·{' '}
                            {formatRelativeTime(d.mergedAt)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-slate-600">{d.note}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Audit Trail */}
              <div>
                <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
                  <History className="h-3.5 w-3.5" />
                  Audit Log
                </h4>
                <div className="space-y-2 border-l-2 border-slate-200 pl-3.5">
                  {(data?.auditLogs || []).map((log) => (
                    <div key={log.id} className="text-xs">
                      <p className="font-semibold text-slate-800">
                        {log.actorName}{' '}
                        <span className="font-normal text-slate-400">
                          · {formatDateTime(log.createdAt)}
                        </span>
                      </p>
                      <p className="text-slate-600">{log.details}</p>
                    </div>
                  ))}
                  {(!data?.auditLogs || data.auditLogs.length === 0) && (
                    <p className="text-xs text-slate-400">No audit entries logged yet.</p>
                  )}
                </div>
              </div>

              {/* Linked Webhook Alerts */}
              {data?.alerts?.length > 0 && (
                <div>
                  <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
                    Alert Engine Dispatches
                  </h4>
                  <div className="space-y-2">
                    {data.alerts.map((n) => (
                      <div
                        key={n.id}
                        className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs"
                      >
                        {n.channel === 'WhatsApp' ? (
                          <MessageSquare className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <Mail className="h-4 w-4 text-sky-600 shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-slate-900">{n.title}</span>
                            <span className="text-[10px] text-emerald-700 font-medium">
                              {n.status}
                            </span>
                          </div>
                          <p className="text-slate-600 mt-0.5">{n.message}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Sticky action footer */}
        {ticket && isAdmin && ticket.status !== 'Resolved' && (
          <div className="border-t border-slate-200 bg-slate-50 px-5 py-3 flex items-center justify-end gap-2">
            {ticket.status === 'Reported' && onAcceptTicket && (
              <button
                type="button"
                onClick={() => onAcceptTicket(ticket)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-950 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-900 cursor-pointer"
              >
                <UserCheck className="h-3.5 w-3.5" />
                Assign
              </button>
            )}
            {onOpenProofModal && (
              <button
                type="button"
                onClick={() => onOpenProofModal(ticket)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
              >
                <Camera className="h-3.5 w-3.5" />
                Proof &amp; Resolve
              </button>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
