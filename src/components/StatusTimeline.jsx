import React from 'react';
import { Check, CircleDot, Clock } from 'lucide-react';
import { formatDateTime } from '../utils/format';

const STEPS = [
  { key: 'Reported', label: 'Reported' },
  { key: 'Assigned', label: 'Assigned' },
  { key: 'Resolved', label: 'Resolved' },
];

export default function StatusTimeline({ status, createdAt, assignedAt, resolvedAt, compact = false }) {
  const activeIdx = Math.max(
    0,
    STEPS.findIndex((s) => s.key === status)
  );
  const timestamps = {
    Reported: createdAt,
    Assigned: assignedAt,
    Resolved: resolvedAt,
  };

  return (
    <div className={compact ? 'py-1' : 'py-2'}>
      <div className="flex items-center">
        {STEPS.map((step, idx) => {
          const isCompleted = idx < activeIdx || (idx === 2 && status === 'Resolved');
          const isCurrent = idx === activeIdx && status !== 'Resolved';

          return (
            <React.Fragment key={step.key}>
              <div className="flex flex-col items-center">
                <div
                  className={`flex h-6 w-6 items-center justify-center rounded-full border text-xs font-semibold transition-colors ${
                    isCompleted
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : isCurrent
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700 ring-4 ring-indigo-100'
                        : 'border-slate-300 bg-white text-slate-400'
                  }`}
                >
                  {isCompleted ? (
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                  ) : isCurrent ? (
                    <CircleDot className="h-3.5 w-3.5" />
                  ) : (
                    <Clock className="h-3 w-3" />
                  )}
                </div>
                <span
                  className={`mt-1 text-[11px] font-medium ${
                    isCompleted
                      ? 'text-emerald-700'
                      : isCurrent
                        ? 'text-indigo-700'
                        : 'text-slate-400'
                  }`}
                >
                  {step.label}
                </span>
                {!compact && (
                  <span className="text-[10px] text-slate-400 mt-0.5 whitespace-nowrap">
                    {timestamps[step.key] ? formatDateTime(timestamps[step.key]) : 'Pending'}
                  </span>
                )}
              </div>
              {idx < STEPS.length - 1 && (
                <div
                  className={`mx-1.5 h-0.5 flex-1 rounded-full ${
                    idx < activeIdx ? 'bg-emerald-500' : 'bg-slate-200'
                  } ${compact ? '-mt-4' : '-mt-8'}`}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
