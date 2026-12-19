import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Printer, X, QrCode } from 'lucide-react';

function QrStickerCard({ room, onSelectRoom }) {
  const [dataUrl, setDataUrl] = useState('');

  useEffect(() => {
    let active = true;
    const payload = `${window.location.origin}/?scan=${encodeURIComponent(room.qrCodeId)}`;
    QRCode.toDataURL(payload, {
      width: 220,
      margin: 1,
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [room.qrCodeId]);

  return (
    <div className="flex flex-col items-center rounded-xl border-2 border-dashed border-slate-300 bg-white p-3.5 text-center break-inside-avoid">
      <div className="mb-1.5 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-teal-700">
        <QrCode className="h-3 w-3" />
        ScanFix · Dr. Bmn College
      </div>
      {dataUrl ? (
        <img
          src={dataUrl}
          alt={`QR code for ${room.roomName}`}
          className="h-32 w-32 rounded-lg border border-slate-100"
        />
      ) : (
        <div className="h-32 w-32 rounded-lg bg-slate-100 animate-pulse" />
      )}
      <p className="mt-2 text-xs font-bold text-slate-900">{room.roomName}</p>
      <p className="text-[11px] text-slate-500">
        {room.block} · {room.floor}
      </p>
      <span className="mt-1 rounded bg-slate-900 px-2 py-0.5 font-mono text-[10px] font-semibold text-teal-300">
        {room.qrCodeId}
      </span>
      <p className="mt-1.5 text-[10px] text-slate-400">Scan to report issue in 30s</p>
      {onSelectRoom && (
        <button
          type="button"
          onClick={() => onSelectRoom(room.qrCodeId)}
          className="no-print mt-2 w-full rounded-lg border border-teal-200 bg-teal-50 py-1 text-[11px] font-semibold text-teal-700 hover:bg-teal-100"
        >
          Simulate Scan
        </button>
      )}
    </div>
  );
}

export default function QrStickersModal({ open, rooms, onClose, onSelectRoom }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div
        id="qr-print-area"
        className="animate-fade-up flex max-h-[90vh] w-full max-w-5xl flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 no-print">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Printable Campus Room QR Stickers</h2>
            <p className="text-xs text-slate-500">
              Near-zero hardware setup: print and paste outside each room, or scan live from your phone during judging.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Printer className="h-4 w-4" />
              Print Sheet
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto p-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {rooms.map((room) => (
              <QrStickerCard
                key={room.id}
                room={room}
                onSelectRoom={onSelectRoom ? (code) => {
                  onSelectRoom(code);
                  onClose();
                } : null}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
