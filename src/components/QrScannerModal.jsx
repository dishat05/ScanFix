import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, QrCode, X, Sparkles, Search, AlertCircle } from 'lucide-react';

export default function QrScannerModal({ open, rooms, onClose, onRoomResolved }) {
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [manualCode, setManualCode] = useState('');
  const scannerRef = useRef(null);
  const readerId = 'scanfix-qr-reader';

  const stopCamera = async () => {
    try {
      if (scannerRef.current && scannerRef.current.isScanning) {
        await scannerRef.current.stop();
        await scannerRef.current.clear();
      }
    } catch {
      // Ignore stop errors
    } finally {
      scannerRef.current = null;
      setCameraActive(false);
    }
  };

  useEffect(() => {
    if (!open) {
      stopCamera();
      setCameraError('');
      setManualCode('');
    }
    return () => {
      stopCamera();
    };
  }, [open]);

  const startCamera = async () => {
    setCameraError('');
    try {
      const instance = new Html5Qrcode(readerId);
      scannerRef.current = instance;
      await instance.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        async (decodedText) => {
          const cleaned = decodedText.trim();
          await stopCamera();
          // Extract QR code ID if a full URL was scanned
          const match = cleaned.match(/BMN-[A-Z0-9]+-[A-Z0-9]+/i);
          onRoomResolved(match ? match[0].toUpperCase() : cleaned);
        },
        () => {}
      );
      setCameraActive(true);
    } catch (err) {
      setCameraError(
        'Camera permission denied or no camera detected. Use instant QR sticker tap or type a Room ID below.'
      );
      setCameraActive(false);
    }
  };

  if (!open) return null;

  const sampleRooms = rooms.filter((r) =>
    ['BMN-2F-COM', 'BMN-2F-SPT', 'BMN-5F-LAB1', 'BMN-6F-SEM1', 'BMN-8F-LIB1', 'BMN-LFT-F1'].includes(
      r.qrCodeId
    )
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="animate-fade-up w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700 border border-teal-200">
              <QrCode className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Scan Room QR Sticker</h2>
              <p className="text-xs text-slate-500">Auto-fills Block, Floor & Room ID instantly</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Camera preview area */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-900">
            <div id={readerId} className={cameraActive ? 'w-full' : 'hidden'} />
            {!cameraActive && (
              <div className="flex flex-col items-center justify-center px-6 py-8 text-center">
                <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-800 text-teal-400 ring-1 ring-slate-700">
                  <Camera className="h-7 w-7" />
                </div>
                <p className="text-sm font-semibold text-white">Point camera at a campus room QR</p>
                <p className="mt-1 text-xs text-slate-400">
                  Works directly in your browser — zero app install needed.
                </p>
                <button
                  type="button"
                  onClick={startCamera}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-teal-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-teal-400 transition-colors"
                >
                  <Camera className="h-4 w-4" />
                  Enable Live Camera Scanner
                </button>
              </div>
            )}
          </div>

          {cameraError && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{cameraError}</span>
            </div>
          )}

          {/* Direct QR ID input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!manualCode.trim()) return;
              stopCamera();
              onRoomResolved(manualCode.trim().toUpperCase());
            }}
            className="flex gap-2"
          >
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                placeholder="Enter QR Code ID (e.g. BMN-B-101)"
                className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Resolve
            </button>
          </form>

          {/* Instant sample QR stickers for live demo */}
          <div>
            <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <Sparkles className="h-3.5 w-3.5 text-teal-600" />
              Quick Demo QR Stickers (1-Tap Scan)
            </div>
            <div className="grid grid-cols-2 gap-2">
              {sampleRooms.map((room) => (
                <button
                  key={room.id}
                  type="button"
                  onClick={() => {
                    stopCamera();
                    onRoomResolved(room.qrCodeId);
                  }}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-left hover:border-teal-400 hover:bg-teal-50/50 transition-all"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-900">{room.roomName}</p>
                    <p className="text-[10px] font-mono text-slate-500">{room.qrCodeId}</p>
                  </div>
                  {room.openTickets > 0 && (
                    <span className="ml-2 shrink-0 rounded-full bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                      {room.openTickets}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
