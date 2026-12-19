import React, { useEffect, useRef, useState } from 'react';
import {
  QrCode,
  Camera,
  MapPin,
  Send,
  UploadCloud,
  X,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  LogIn,
} from 'lucide-react';
import { api } from '../api';
import QrScannerModal from '../components/QrScannerModal';

export default function PublicReportView({ initialScanCode, onGoToLogin }) {
  const [rooms, setRooms] = useState([]);
  const [floorFilter, setFloorFilter] = useState('All');
  const [selectedRoomId, setSelectedRoomId] = useState('');
  const [resolvedRoom, setResolvedRoom] = useState(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [note, setNote] = useState('');
  const [reporterName, setReporterName] = useState('');
  const [reporterEmail, setReporterEmail] = useState('');
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    api
      .getRooms()
      .then((res) => setRooms(res.rooms || []))
      .catch(() => {});
  }, []);

  const resolveQrCode = async (code) => {
    setError('');
    try {
      const res = await api.lookupRoomByQr(code);
      setResolvedRoom(res.room);
      setSelectedRoomId(res.room.id);
      setScannerOpen(false);
    } catch (err) {
      setError(err.message || 'Room QR not recognized.');
    }
  };

  useEffect(() => {
    if (initialScanCode) {
      resolveQrCode(initialScanCode);
    }
  }, [initialScanCode]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!resolvedRoom) {
      setError('Please scan a room QR code or select a room first.');
      return;
    }
    if (!note.trim()) {
      setError('Please describe the problem briefly.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('qrCodeId', resolvedRoom.qrCodeId);
      formData.append('roomId', resolvedRoom.id);
      formData.append('note', note.trim());
      if (reporterName.trim()) formData.append('reporterName', reporterName.trim());
      if (reporterEmail.trim()) formData.append('reporterEmail', reporterEmail.trim());
      if (photoFile) formData.append('photo', photoFile);

      const res = await api.submitPublicTicket(formData);
      setResult(res);
    } catch (err) {
      setError(err.message || 'Could not submit complaint.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#060f24] via-[#0b1c40] to-[#0f2957] text-white flex flex-col">
      <header className="mx-auto flex w-full max-w-2xl items-center justify-between px-4 py-4">
        <button
          type="button"
          onClick={onGoToLogin}
          className="inline-flex items-center gap-1.5 rounded-xl border border-blue-300/20 bg-white/5 px-3 py-1.5 text-xs font-medium text-blue-100 hover:bg-white/10 cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Sign in
        </button>
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/20 border border-blue-300/25">
            <img src="/icon.svg" alt="ScanFix" className="h-5 w-5" />
          </div>
          <span className="text-sm font-bold tracking-tight">ScanFix Quick Report</span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-xl flex-1 px-4 py-4 pb-10">
        {result ? (
          <div className="animate-fade-up rounded-2xl border border-emerald-400/30 bg-[#0d1f44]/90 p-6 sm:p-8 shadow-2xl text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">
                {result.duplicateMerged ? 'Merged into Active Ticket' : 'Complaint Submitted'}
              </h1>
              <p className="mt-1 text-sm text-blue-100/80">
                Reference ID:{' '}
                <span className="font-mono font-bold text-cyan-300">
                  {result.ticket.ticketCode}
                </span>
              </p>
            </div>

            <div className="rounded-xl border border-blue-300/20 bg-[#081533]/80 p-4 text-left text-xs space-y-1.5 text-blue-100/85">
              <p>
                <strong>Location:</strong> {result.ticket.department} · {result.ticket.roomName}
              </p>
              <p>
                <strong>AI Category:</strong> {result.ticket.category} ({result.ticket.severity} Priority)
              </p>
              <p>
                <strong>Status:</strong> {result.ticket.status}
              </p>
              {result.duplicateMerged && (
                <p className="text-cyan-300">
                  Another student already reported this exact issue — we combined your report to boost priority.
                </p>
              )}
            </div>

            <div className="rounded-xl border border-blue-400/25 bg-blue-500/10 p-3.5 text-xs text-blue-100">
              Want to track whether this complaint is resolved? Sign in with Google to view live status &amp; repair proof photos.
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                type="button"
                onClick={onGoToLogin}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-500 to-cyan-500 py-2.5 text-sm font-semibold text-white hover:from-blue-400 hover:to-cyan-400 cursor-pointer"
              >
                <LogIn className="h-4 w-4" />
                Sign in to Track Status
              </button>
              <button
                type="button"
                onClick={() => {
                  setResult(null);
                  setNote('');
                  setPhotoFile(null);
                  setPhotoPreview('');
                }}
                className="rounded-xl border border-blue-300/25 bg-white/5 px-4 py-2.5 text-xs font-semibold text-blue-100 hover:bg-white/10 cursor-pointer"
              >
                Report Another
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-blue-300/20 bg-[#0d1f44]/85 p-6 shadow-2xl backdrop-blur-xl space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-cyan-500/15 border border-cyan-400/30 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-cyan-200">
                  No Login Required
                </span>
                <h1 className="mt-1.5 text-xl font-bold text-white">Raise a Complaint</h1>
                <p className="text-xs text-blue-200/75">
                  Scan any classroom QR sticker to report an issue directly to College Admin.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setScannerOpen(true)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-cyan-500 px-3.5 py-2.5 text-xs font-bold text-slate-950 hover:bg-cyan-400 cursor-pointer"
              >
                <QrCode className="h-4 w-4" />
                Scan QR
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {resolvedRoom ? (
                <div className="flex items-start justify-between gap-2 rounded-xl border border-cyan-400/35 bg-cyan-500/10 p-3.5">
                  <div className="flex items-start gap-2.5">
                    <MapPin className="h-4 w-4 text-cyan-300 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-sm font-bold text-white">
                        {resolvedRoom.roomName}{' '}
                        <span className="font-mono text-[11px] text-cyan-300">
                          ({resolvedRoom.qrCodeId})
                        </span>
                      </p>
                      <p className="text-xs text-blue-100/80">
                        {resolvedRoom.department} · {resolvedRoom.floor} · {resolvedRoom.roomType}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setResolvedRoom(null);
                      setSelectedRoomId('');
                    }}
                    className="rounded-lg p-1 text-blue-200 hover:bg-white/10"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-medium text-blue-100/90">
                      Select Floor &amp; Room (or tap Scan QR)
                    </label>
                    <select
                      value={floorFilter}
                      onChange={(e) => {
                        setFloorFilter(e.target.value);
                        setSelectedRoomId('');
                      }}
                      className="rounded-lg border border-blue-300/25 bg-[#081533] px-2 py-1 text-[11px] font-semibold text-cyan-200 max-w-[230px]"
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
                    className="w-full rounded-xl border border-blue-300/20 bg-[#081533] px-3 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                  >
                    <option value="">Choose Room / Lab / Washroom / Lift...</option>
                    {rooms
                      .filter((r) => floorFilter === 'All' || r.floor === floorFilter)
                      .map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.floor} · {r.roomName} ({r.qrCodeId})
                        </option>
                      ))}
                  </select>
                </div>
              )}

              {/* Photo */}
              <div>
                <label className="mb-1.5 block text-xs font-medium text-blue-100/90">
                  Issue Photo (Optional)
                </label>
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
                  <div className="relative overflow-hidden rounded-xl border border-blue-300/30">
                    <img src={photoPreview} alt="Preview" className="h-36 w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoFile(null);
                        setPhotoPreview('');
                      }}
                      className="absolute right-2 top-2 rounded-full bg-slate-900/80 p-1 text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-blue-300/30 bg-[#081533]/60 py-4 text-xs font-medium text-blue-100 hover:border-cyan-400 hover:bg-[#081533] cursor-pointer"
                  >
                    <Camera className="h-4 w-4 text-cyan-300" />
                    Tap to snap or upload photo
                    <UploadCloud className="h-4 w-4 text-blue-300/60" />
                  </button>
                )}
              </div>

              {/* Issue Note */}
              <div>
                <label className="mb-1.5 block text-xs font-medium text-blue-100/90">
                  Describe the issue <span className="text-rose-400">*</span>
                </label>
                <textarea
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g. Projector blank screen, AC leaking water, fan not working..."
                  className="w-full rounded-xl border border-blue-300/20 bg-[#081533]/80 px-3 py-2.5 text-sm text-white placeholder:text-blue-200/35 focus:border-cyan-400 focus:outline-none"
                  required
                />
              </div>

              {/* Optional Name & Email for later tracking */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-blue-200/80">
                    Your Name (optional)
                  </label>
                  <input
                    type="text"
                    value={reporterName}
                    onChange={(e) => setReporterName(e.target.value)}
                    placeholder="Leave blank for anonymous"
                    className="w-full rounded-xl border border-blue-300/20 bg-[#081533]/80 px-3 py-2 text-xs text-white placeholder:text-blue-200/35 focus:border-cyan-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-blue-200/80">
                    Google Email to track (optional)
                  </label>
                  <input
                    type="email"
                    value={reporterEmail}
                    onChange={(e) => setReporterEmail(e.target.value)}
                    placeholder="yourname@gmail.com"
                    className="w-full rounded-xl border border-blue-300/20 bg-[#081533]/80 px-3 py-2 text-xs text-white placeholder:text-blue-200/35 focus:border-cyan-400 focus:outline-none"
                  />
                </div>
              </div>

              {error && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-400/30 bg-rose-500/15 p-3 text-xs text-rose-200">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-500 to-cyan-500 py-3 text-sm font-semibold text-white shadow-lg hover:from-blue-400 hover:to-cyan-400 disabled:opacity-60 cursor-pointer"
              >
                <Send className="h-4 w-4" />
                {submitting ? 'Submitting...' : 'Submit Complaint'}
              </button>
            </form>
          </div>
        )}
      </main>

      <QrScannerModal
        open={scannerOpen}
        rooms={rooms}
        onClose={() => setScannerOpen(false)}
        onRoomResolved={resolveQrCode}
      />
    </div>
  );
}
