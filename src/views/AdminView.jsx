import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  Printer,
  FileBarChart2,
  Building2,
  RefreshCw,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import { api } from '../api';
import { CATEGORY_STYLES } from '../utils/format';
import TicketCard from '../components/TicketCard';

const HEATMAP_STYLES = {
  Critical: { card: 'border-rose-300 bg-rose-50 text-rose-900', badge: 'bg-rose-600 text-white' },
  Elevated: { card: 'border-amber-300 bg-amber-50 text-amber-900', badge: 'bg-amber-500 text-white' },
  Watch: { card: 'border-sky-200 bg-sky-50 text-sky-900', badge: 'bg-sky-600 text-white' },
  Healthy: { card: 'border-emerald-200 bg-emerald-50/70 text-emerald-900', badge: 'bg-emerald-600 text-white' },
};

export default function AdminView({
  user,
  analytics,
  tickets,
  onOpenDetail,
  onAcceptTicket,
  onOpenProofModal,
  onTriggerSlaCheck,
  onOpenQrStickers,
  onPushToast,
}) {
  const [adminTab, setAdminTab] = useState('reports'); // 'reports' | 'tickets' | 'overview'
  const [selectedMonth, setSelectedMonth] = useState('');
  const [report, setReport] = useState(null);
  const [loadingReport, setLoadingReport] = useState(false);
  const [ticketFilter, setTicketFilter] = useState('Active');
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [heatmapFloor, setHeatmapFloor] = useState('');
  const [checkingSla, setCheckingSla] = useState(false);

  const summary = analytics?.summary || {};
  const floorStats = analytics?.floorStats || [];
  const activeHeatmapFloor =
    heatmapFloor || floorStats.find((f) => f.floor.includes('Floor 5'))?.floor || floorStats[0]?.floor || '';

  useEffect(() => {
    let mounted = true;
    setLoadingReport(true);
    api
      .getMonthlyReport(selectedMonth)
      .then((res) => {
        if (mounted) {
          setReport(res);
          if (!selectedMonth && res.selectedMonth) setSelectedMonth(res.selectedMonth);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoadingReport(false);
      });
    return () => {
      mounted = false;
    };
  }, [selectedMonth, tickets.length]);

  const displayedTickets = tickets.filter((t) => {
    if (ticketFilter === 'Active' && t.status === 'Resolved') return false;
    if (ticketFilter === 'Overdue' && !(t.isOverdue && t.status !== 'Resolved')) return false;
    if (ticketFilter === 'Resolved' && t.status !== 'Resolved') return false;
    return true;
  });

  const handleDownloadCsv = async () => {
    try {
      await api.downloadMonthlyReportCsv(selectedMonth || report?.selectedMonth || 'all');
      onPushToast({ type: 'success', title: 'CSV Report Downloaded' });
    } catch (err) {
      onPushToast({ type: 'error', title: 'Export Failed', message: err.message });
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6">
      {/* Dark Blue Admin Banner WITH Live Resolution Score */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 rounded-2xl bg-gradient-to-r from-[#0b1c40] to-[#122b5e] p-5 text-white shadow-sm no-print">
        <div className="space-y-2">
          <span className="inline-flex items-center rounded-full bg-cyan-500/20 border border-cyan-300/30 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-cyan-200">
            ScanFix Admin · 9 Floors · 4 Lifts · 27 Washrooms
          </span>
          <h1 className="text-2xl font-bold tracking-tight">
            Admin Control, Live Score &amp; Monthly Reports
          </h1>
          <p className="text-xs text-blue-100/75">
            Monitor complaints across all 9 floors — Junior College HMN, B.Sc Home Science, Nutrition, Textile, BCA/BSc-IT, Law, Polytechnic, Nursing, Library &amp; Human Development.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-3 rounded-2xl border border-cyan-400/30 bg-[#07132c]/80 px-4 py-3">
            <div className="text-right">
              <p className="text-[10px] font-bold uppercase tracking-wide text-cyan-200">
                Live Score
              </p>
              <p className="text-xs font-medium text-blue-100/80">
                {summary.scoreLabel || 'On Track'}
              </p>
            </div>
            <div className="text-3xl font-extrabold tabular-nums text-cyan-300">
              {summary.liveScore ?? 0}%
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenQrStickers}
            className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-400 px-3.5 py-2.5 text-xs font-bold text-slate-950 hover:bg-cyan-300 cursor-pointer"
          >
            <QrCode className="h-4 w-4" />
            QR Stickers
          </button>
          <button
            type="button"
            onClick={async () => {
              setCheckingSla(true);
              try {
                await onTriggerSlaCheck();
              } finally {
                setCheckingSla(false);
              }
            }}
            disabled={checkingSla}
            className="inline-flex items-center gap-1.5 rounded-xl border border-blue-300/25 bg-white/10 px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-white/20 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${checkingSla ? 'animate-spin' : ''}`} />
            Check SLA
          </button>
        </div>
      </div>

      {/* KPI Strip (NO spent/expense cards!) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
            Total Complaints
            <FileBarChart2 className="h-4 w-4 text-blue-600" />
          </div>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
            {summary.totalTickets || 0}
          </p>
          <p className="text-[11px] text-slate-500">
            {summary.openTickets || 0} pending · {summary.resolvedTickets || 0} solved
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-semibold text-emerald-700">
            Proof-Verified Closed
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-1.5 text-2xl font-bold text-emerald-900 tabular-nums">
            {summary.photoVerifiedRate || 100}%
          </p>
          <p className="text-[11px] text-emerald-700/80">
            {summary.resolvedTickets || 0} resolved with photo
          </p>
        </div>

        <div className="rounded-2xl border border-rose-200 bg-rose-50/40 p-4 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-semibold text-rose-700">
            Overdue Alerts
            <AlertTriangle className="h-4 w-4 text-rose-600" />
          </div>
          <p className="mt-1.5 text-2xl font-bold text-rose-700 tabular-nums">
            {summary.overdueTickets || 0}
          </p>
          <p className="text-[11px] text-rose-700/80">SLA target breached</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
            Avg Turnaround
            <Clock className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
            {summary.avgTurnaroundHours || 0}h
          </p>
          <p className="text-[11px] text-slate-500">
            {summary.duplicatesMerged || 0} duplicates merged
          </p>
        </div>
      </div>

      {/* Admin Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 no-print">
        {[
          { key: 'reports', label: 'Monthly Reports', icon: FileBarChart2 },
          { key: 'tickets', label: `All Complaints (${summary.openTickets || 0} Open)`, icon: AlertTriangle },
          { key: 'overview', label: '9-Floor Building Heatmap', icon: Building2 },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = adminTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setAdminTab(tab.key)}
              className={`inline-flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-xs font-bold transition-colors cursor-pointer ${
                active
                  ? 'border-blue-600 text-blue-700'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Monthly Complaint Reports (NO spent/expenses!) */}
      {adminTab === 'reports' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-center gap-3">
              <label className="text-xs font-bold text-slate-700">Select Report Period:</label>
              <select
                value={selectedMonth || report?.selectedMonth || ''}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-900 focus:border-blue-500 focus:outline-none cursor-pointer"
              >
                {(report?.availableMonths || []).map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
                <option value="all">All Time</option>
              </select>
            </div>

            <div className="flex items-center gap-2 no-print">
              <button
                type="button"
                onClick={handleDownloadCsv}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
              >
                <Download className="h-4 w-4" />
                Download CSV Report
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                <Printer className="h-4 w-4" />
                Print / Save PDF
              </button>
            </div>
          </div>

          {loadingReport || !report ? (
            <div className="h-40 rounded-2xl bg-slate-100 animate-pulse" />
          ) : (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="rounded-2xl border border-blue-200 bg-blue-50/50 p-4">
                  <p className="text-[11px] font-semibold text-blue-800">
                    Raised ({report.monthLabel})
                  </p>
                  <p className="mt-1 text-2xl font-bold text-blue-950 tabular-nums">
                    {report.summary.totalRaised}
                  </p>
                  <p className="text-[11px] text-blue-700">
                    +{report.summary.duplicatesMerged} duplicates merged
                  </p>
                </div>

                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4">
                  <p className="text-[11px] font-semibold text-emerald-800">Resolution Rate</p>
                  <p className="mt-1 text-2xl font-bold text-emerald-900 tabular-nums">
                    {report.summary.resolutionRate}%
                  </p>
                  <p className="text-[11px] text-emerald-700">Live monthly score</p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                  <p className="text-[11px] font-semibold text-slate-500">Resolved</p>
                  <p className="mt-1 text-2xl font-bold text-emerald-700 tabular-nums">
                    {report.summary.resolved}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                  <p className="text-[11px] font-semibold text-slate-500">Pending</p>
                  <p className="mt-1 text-2xl font-bold text-amber-700 tabular-nums">
                    {report.summary.pending}
                  </p>
                </div>
              </div>

              {/* Trend + Category Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <h3 className="text-sm font-bold text-slate-900">Monthly Complaints Trend</h3>
                  <p className="text-xs text-slate-500 mb-4">Raised vs Resolved by month.</p>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={report.monthlyTrend} margin={{ left: -20, right: 8 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                        <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                        <Tooltip />
                        <Bar dataKey="raised" name="Raised" fill="#0b1c40" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="resolved" name="Resolved" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </section>

                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <h3 className="text-sm font-bold text-slate-900">
                    Category Breakdown ({report.monthLabel})
                  </h3>
                  <p className="text-xs text-slate-500 mb-4">Complaints by maintenance team.</p>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={report.byCategory} margin={{ left: -20, right: 8 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                        <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                        <Tooltip />
                        <Bar dataKey="resolved" name="Resolved" stackId="a" fill="#059669" />
                        <Bar dataKey="pending" name="Pending" stackId="a" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </section>
              </div>

              {/* Department Breakdown Table */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <h3 className="text-sm font-bold text-slate-900 mb-3">
                  Department Breakdown ({report.monthLabel})
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="border-b border-slate-200 text-[10px] uppercase text-slate-500">
                        <th className="py-2">Department</th>
                        <th className="py-2 text-center">Raised</th>
                        <th className="py-2 text-center">Resolved</th>
                        <th className="py-2 text-center">Pending</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {report.byDepartment.map((d) => (
                        <tr key={d.department} className="hover:bg-slate-50">
                          <td className="py-2 font-semibold text-slate-800">{d.department}</td>
                          <td className="py-2 text-center tabular-nums font-medium">{d.raised}</td>
                          <td className="py-2 text-center text-emerald-700 font-semibold tabular-nums">
                            {d.resolved}
                          </td>
                          <td className="py-2 text-center text-amber-700 font-semibold tabular-nums">
                            {d.pending}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Itemized Complaint Log */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
                <h3 className="text-sm font-bold text-slate-900">
                  Complaint Register ({report.monthLabel})
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-[10px] uppercase text-slate-500">
                        <th className="py-2 pr-3">ID</th>
                        <th className="py-2 px-2">Date</th>
                        <th className="py-2 px-2">Floor &amp; Room</th>
                        <th className="py-2 px-2">Department</th>
                        <th className="py-2 px-2">Issue</th>
                        <th className="py-2 pl-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {report.tickets.map((t) => (
                        <tr key={t.id} className="hover:bg-slate-50">
                          <td className="py-2.5 pr-3 font-mono font-bold text-slate-800">
                            <button
                              type="button"
                              onClick={() => onOpenDetail(t.id)}
                              className="hover:text-blue-600 cursor-pointer"
                            >
                              {t.ticketCode}
                            </button>
                          </td>
                          <td className="py-2.5 px-2 text-slate-500 whitespace-nowrap">
                            {new Date(t.createdAt).toLocaleDateString('en-IN')}
                          </td>
                          <td className="py-2.5 px-2">
                            <span className="font-semibold text-slate-800">{t.roomName}</span>
                            <span className="block text-[11px] text-slate-500">{t.floor}</span>
                          </td>
                          <td className="py-2.5 px-2 text-slate-700">{t.department}</td>
                          <td className="py-2.5 px-2 max-w-xs truncate text-slate-700">{t.note}</td>
                          <td className="py-2.5 pl-2">
                            <span
                              className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                t.status === 'Resolved'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : t.status === 'Assigned'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-indigo-100 text-indigo-800'
                              }`}
                            >
                              {t.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}
        </div>
      )}

      {/* TAB 2: All Complaints Queue */}
      {adminTab === 'tickets' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {['Active', 'Overdue', 'Resolved'].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setTicketFilter(f)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                  ticketFilter === f
                    ? 'bg-blue-950 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {displayedTickets.map((ticket) => (
              <TicketCard
                key={ticket.id}
                ticket={ticket}
                user={user}
                mode="admin"
                onOpenDetail={onOpenDetail}
                onAcceptTicket={onAcceptTicket}
                onOpenProofModal={onOpenProofModal}
              />
            ))}
          </div>
          {displayedTickets.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-xs text-slate-500">
              <CheckCircle2 className="mx-auto h-6 w-6 text-emerald-500 mb-2" />
              No {ticketFilter.toLowerCase()} complaints.
            </div>
          )}
        </div>
      )}

      {/* TAB 3: 9-Floor Building Heatmap */}
      {adminTab === 'overview' && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              9-Floor Building Heatmap ({activeHeatmapFloor})
            </h2>
            <p className="text-xs text-slate-500">
              Select any floor (1–9) or the 4 lifts — includes 3 washrooms per floor, Common Room &amp; Sports Room (2F), 4 Labs (5F), Seminar Room (6F), and Library (8F).
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {floorStats.map((fs) => {
              const active = activeHeatmapFloor === fs.floor;
              return (
                <button
                  key={fs.floor}
                  type="button"
                  onClick={() => {
                    setHeatmapFloor(fs.floor);
                    setSelectedRoom(null);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? 'border-blue-950 bg-blue-950 text-white'
                      : fs.overdueTickets > 0
                        ? 'border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100'
                        : fs.openTickets > 0
                          ? 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {fs.floor}
                  {fs.openTickets > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                        active ? 'bg-cyan-400 text-slate-950' : 'bg-rose-600 text-white'
                      }`}
                    >
                      {fs.openTickets}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
            {(analytics?.roomHeatmap || [])
              .filter((r) => r.floor === activeHeatmapFloor)
              .map((room) => {
                const style = HEATMAP_STYLES[room.riskLevel] || HEATMAP_STYLES.Healthy;
                return (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => setSelectedRoom(room)}
                    className={`flex flex-col rounded-xl border p-3 text-left transition-all cursor-pointer ${style.card} ${
                      selectedRoom?.id === room.id ? 'ring-2 ring-slate-900' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono text-[10px] font-bold">{room.roomNumber}</span>
                      <span className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${style.badge}`}>
                        {room.openTickets > 0 ? `${room.openTickets} open` : 'OK'}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs font-semibold leading-tight">
                      {room.roomName}
                    </p>
                    <p className="mt-1 text-[10px] opacity-75">
                      {room.roomType} · {room.department}
                    </p>
                  </button>
                );
              })}
          </div>

          {selectedRoom && (
            <div className="rounded-xl border border-slate-300 bg-slate-50 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-slate-900">
                  {selectedRoom.roomName} ({selectedRoom.qrCodeId})
                </h4>
                <button
                  type="button"
                  onClick={() => setSelectedRoom(null)}
                  className="text-xs font-semibold text-slate-500"
                >
                  Close
                </button>
              </div>
              {selectedRoom.recentTickets?.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  {selectedRoom.recentTickets.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onOpenDetail(t.id)}
                      className="rounded-xl border border-slate-200 bg-white p-3 text-left cursor-pointer hover:border-blue-400"
                    >
                      <div className="flex justify-between">
                        <span className="font-mono text-[10px] font-bold">{t.ticketCode}</span>
                        <span className={`rounded-full border px-1.5 py-0.5 text-[9px] font-semibold ${CATEGORY_STYLES[t.category]}`}>
                          {t.category}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs text-slate-700">{t.note}</p>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-emerald-700 font-medium">
                  No complaints recorded for this room yet.
                </p>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
