export const SEVERITY_STYLES = {
  Critical: 'bg-rose-50 text-rose-700 border-rose-200',
  High: 'bg-amber-50 text-amber-800 border-amber-200',
  Medium: 'bg-sky-50 text-sky-700 border-sky-200',
  Low: 'bg-slate-100 text-slate-700 border-slate-200',
};

export const STATUS_STYLES = {
  Reported: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Assigned: 'bg-amber-50 text-amber-700 border-amber-200',
  Resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

export const CATEGORY_STYLES = {
  IT: 'bg-violet-50 text-violet-700 border-violet-200',
  Electrical: 'bg-amber-50 text-amber-700 border-amber-200',
  Plumbing: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  Housekeeping: 'bg-teal-50 text-teal-700 border-teal-200',
  Furniture: 'bg-orange-50 text-orange-700 border-orange-200',
};

export function formatRelativeTime(iso) {
  if (!iso) return 'Just now';
  const diffSec = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.round(diffHr / 24);
  return `${diffDays}d ago`;
}

export function formatSlaCountdown(slaDueAt, status) {
  if (status === 'Resolved') {
    return { label: 'Closed', overdue: false, urgent: false };
  }
  const diffMs = new Date(slaDueAt).getTime() - Date.now();
  const absSec = Math.abs(Math.floor(diffMs / 1000));
  const hrs = Math.floor(absSec / 3600);
  const mins = Math.floor((absSec % 3600) / 60);
  const secs = absSec % 60;

  const formatted =
    hrs > 0
      ? `${hrs}h ${String(mins).padStart(2, '0')}m`
      : `${mins}m ${String(secs).padStart(2, '0')}s`;

  if (diffMs <= 0) {
    return { label: `${formatted} overdue`, overdue: true, urgent: true };
  }
  const urgent = diffMs < 90 * 60 * 1000;
  return { label: `${formatted} left`, overdue: false, urgent };
}

export function formatDateTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}
