import React, { useEffect, useState } from 'react';
import { Clock, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { formatSlaCountdown } from '../utils/format';

export default function SlaTimer({ slaDueAt, status, compact = false }) {
  const [, setTick] = useState(0);

  useEffect(() => {
    if (status === 'Resolved') return undefined;
    const timer = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(timer);
  }, [status]);

  const state = formatSlaCountdown(slaDueAt, status);

  if (status === 'Resolved') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
        <CheckCircle2 className="h-3.5 w-3.5" />
        Verified Closed
      </span>
    );
  }

  if (state.overdue) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700 tabular-nums animate-pulse">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
        {compact ? 'OVERDUE' : `SLA ${state.label}`}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium tabular-nums ${
        state.urgent
          ? 'border-amber-200 bg-amber-50 text-amber-800'
          : 'border-slate-200 bg-slate-50 text-slate-700'
      }`}
    >
      <Clock className="h-3.5 w-3.5 shrink-0" />
      {compact ? state.label.replace(' left', '') : `SLA ${state.label}`}
    </span>
  );
}
