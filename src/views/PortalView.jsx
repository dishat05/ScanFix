import React, { useRef, useState } from 'react';
import {
  QrCode,
  Camera,
  Send,
  MapPin,
  CheckCircle2,
  X,
  UploadCloud,
  AlertTriangle,
  Clock,
  ShieldAlert,
  Bell,
} from 'lucide-react';
import { api } from '../api';
import QrScannerModal from '../components/QrScannerModal';
import TicketCard from '../components/TicketCard';
import { formatRelativeTime } from '../utils/format';

export default function PortalView({
  user,
  rooms,
  tickets,
  notifications = [],
  onTicketCreated,
  onOpenDetail,
  onPushToast,
}) {
  const [floorFilter, setFloorFilter] = useState('All');
  const [selectedRoomId, setSelectedRoomId] = useState('');
  const [resolvedRoom, setResolvedRoom] = useState(null);
  const [note, setNote] = useState('');
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [scannerOpen, setScannerOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [lastResult, setLastResult] = useState(null);
  const [filter, setFilter] = useState('All');
  const fileInputRef = useRef(null);

  const resolveQrCode = async (qrCodeId) => {
    try {
      const res = await api.lookupRoomByQr(qrCodeId);
      setResolvedRoom(res.room);
      setSelectedRoomId(res.room.id);
      setScannerOpen(false);
      onPushToast({
        type: 'success',
        title: `Room Detected: ${res.room.roomName}`,
        message: `${res.room.floor} · ${res.room.department}`,
      });
    } catch (err) {
      onPushToast({ type: 'error', title: 'Invalid QR Sticker', message: err.message });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!resolvedRoom) {
      onPushToast({ type: 'warning', title: 'Select a room', message: 'Scan QR or pick a room.' });
      return;
    }
    if (!note.trim()) {
      onPushToast({ type: 'warning', title: 'Add description', message: 'Describe the issue.' });
      return;
    }

    setSubmitting(true);
    setLastResult(null);
    try {
      const formData = new FormData();
      formData.append('qrCodeId', resolvedRoom.qrCodeId);
      formData.append('roomId', resolvedRoom.id);
      formData.append('note', note.trim());
      if (photoFile) formData.append('photo', photoFile);

      const res = await api.createTicket(formData);
      setLastResult({ type: res.duplicateMerged ? 'merged' : 'created', ...res });
      setNote('');
      setPhotoFile(null);
      setPhotoPreview('');
      onTicketCreated(res);
    } catch (err) {
      if (err.data?.spamBlocked) {
        setLastResult({ type: 'spam', error: err.message });
      } else {
        onPushToast({ type: 'error', title: 'Submission Failed', message: err.message });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const resolvedCount = tickets.filter((t) => t.status === 'Resolved').length;
  const openCount = tickets.length - resolvedCount;

  const displayedTickets = tickets.filter((t) => {
    if (filter === 'Pending' && t.status === 'Resolved') return false;
    if (filter === 'Resolved' && t.status !== 'Resolved') return false;
    return true;
  });

  const filteredRooms = rooms.filter((r) => floorFilter === 'All' || r.floor === floorFilter);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-5">
      {/* Welcome & Live Stats Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div>
          <h1 className="text-lg font-bold text-slate-900">
            Live Tracking · {user?.email}
          </h1>
          <p className="text-xs text-slate-500">
            Track whether your complaints are solved and get instant notifications when updated.
          </p>
        </div>
        <div className="flex items-center gap-2.5 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 font-semibold text-amber-800">
            <Clock className="h-3.5 w-3.5" />
            {openCount} Pending
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 font-semibold text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {resolvedCount} Resolved
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Raise Complaint + Live Notifications */}
        <section className="lg:col-span-5 space-y-4">
          {/* Live Notifications Feed for the Reporter */}
          {notifications.length > 0 && (
            <div className="rounded-2xl border border-blue-200 bg-blue-50/50 p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-blue-900">
                  <Bell className="h-3.5 w-3.5 text-blue-600" />
                  Live Updates on Your Complaints
                </h2>
                <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white">
                  {notifications.length}
                </span>
              </div>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {notifications.slice(0, 5).map((n) => (
                  <div
                    key={n.id}
                    className="rounded-xl border border-blue-100 bg-white px-3 py-2 text-xs shadow-2xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">{n.title}</span>
                      <span className="text-[10px] text-slate-400 whitespace-nowrap">
                        {formatRelativeTime(n.createdAt)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-600">{n.message}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">Raise a Complaint</h2>
                <p className="text-xs text-slate-500">
                  Scan QR or choose any floor (1–9), lab, lift, library, or washroom.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setScannerOpen(true)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-blue-950 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-900 cursor-pointer"
              >
                <QrCode className="h-4 w-4 text-cyan-300" />
                Scan QR
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {resolvedRoom ? (
                <div className="flex items-start justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50/70 p-3.5">
                  <div className="flex items-start gap-2">
                    <MapPin className="h-4 w-4 text-blue-700 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs font-bold text-slate-900">
                        {resolvedRoom.roomName}{' '}
                        <span className="font-mono text-[10px] text-blue-700">
                          ({resolvedRoom.qrCodeId})
                        </span>
                      </p>
                      <p className="text-[11px] text-slate-600">
                        {resolvedRoom.floor} · {resolvedRoom.department}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setResolvedRoom(null);
                      setSelectedRoomId('');
                    }}
                    className="rounded p-1 text-slate-400 hover:bg-white hover:text-slate-700"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-semibold text-slate-700">Location</label>
                    <select
                      value={floorFilter}
                      onChange={(e) => {
                        setFloorFilter(e.target.value);
                        setSelectedRoomId('');
                      }}
                      className="rounded-lg border border-slate-300 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-700 max-w-[240px]"
                    >
                      <option value="All">All 9 Floors &amp; 4 Lifts</option>
                      {[...new Set(rooms.map((r) => r.floor))]
                        .sort((a, b) => {
                          const na = a === 'All Floors (Lifts)' ? 0 : Number((a.match(/Floor (\d+)/) || [])[1] || 99);
                          const nb = b === 'All Floors (Lifts)' ? 0 : Number((b.match(/Floor (\d+)/) || [])[1] || 99);
                          return na - nb;
                        })
                        .map((fl) => (
                          <option key={fl} value={fl}>
                            {fl}
                          </option>
                        ))}
                    </select>
                  </div>
                  <select
                    value={selectedRoomId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setSelectedRoomId(id);
                      setResolvedRoom(rooms.find((r) => r.id === id) || null);
                    }}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
                  >
                    <option value="">Select Room / Lab / Washroom / Lift...</option>
                    {filteredRooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.floor} · {r.roomName} ({r.qrCodeId})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f && f.type.startsWith('image/')) {
                      setPhotoFile(f);
                      setPhotoPreview(URL.createObjectURL(f));
                    }
                  }}
                  className="hidden"
                />
                {photoPreview ? (
                  <div className="relative overflow-hidden rounded-xl border border-slate-200">
                    <img src={photoPreview} alt="Issue" className="h-36 w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoFile(null);
                        setPhotoPreview('');
                      }}
                      className="absolute right-2 top-2 rounded-full bg-slate-900/75 p-1 text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 py-5 text-xs font-semibold text-slate-600 hover:border-blue-400 hover:bg-blue-50/40 cursor-pointer"
                  >
                    <Camera className="h-4 w-4 text-blue-600" />
                    Add photo (optional)
                    <UploadCloud className="h-4 w-4 text-slate-400" />
                  </button>
                )}
              </div>

              <textarea
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Describe the issue clearly..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
                required
              />

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
              >
                <Send className="h-4 w-4" />
                {submitting ? 'Submitting...' : 'Submit Complaint'}
              </button>
            </form>

            {lastResult && (
              <div
                className={`rounded-xl border p-3.5 text-xs ${
                  lastResult.type === 'spam'
                    ? 'border-amber-300 bg-amber-50 text-amber-900'
                    : 'border-emerald-300 bg-emerald-50 text-emerald-900'
                }`}
              >
                {lastResult.type === 'spam' ? (
                  <p className="flex items-center gap-1.5 font-semibold">
                    <AlertTriangle className="h-4 w-4" />
                    {lastResult.error}
                  </p>
                ) : (
                  <p className="flex items-center gap-1.5 font-semibold">
                    <CheckCircle2 className="h-4 w-4" />
                    {lastResult.duplicateMerged
                      ? `Merged into active complaint ${lastResult.ticket.ticketCode}`
                      : `Saved! Tracking ID: ${lastResult.ticket.ticketCode}`}
                  </p>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Right: Track My Complaints */}
        <section className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">Your Complaints</h2>
              <p className="text-xs text-slate-500">
                Auto-refreshes live every 20 seconds
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              {['All', 'Pending', 'Resolved'].map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold cursor-pointer ${
                    filter === f
                      ? 'bg-blue-950 text-white'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {displayedTickets.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <ShieldAlert className="mx-auto h-7 w-7 text-slate-300 mb-2" />
              <p className="text-sm font-semibold text-slate-700">No complaints yet</p>
              <p className="text-xs text-slate-500 mt-1">
                Raise one on the left or via any room QR sticker using {user?.email}.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {displayedTickets.map((ticket) => (
                <TicketCard
                  key={ticket.id}
                  ticket={ticket}
                  user={user}
                  mode="student"
                  onOpenDetail={onOpenDetail}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      <QrScannerModal
        open={scannerOpen}
        rooms={rooms}
        onClose={() => setScannerOpen(false)}
        onRoomResolved={resolveQrCode}
      />
    </div>
  );
}
