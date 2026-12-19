import React, { useState, useRef } from 'react';
import {
  Camera,
  CheckCircle2,
  UploadCloud,
  X,
  AlertCircle,
  Image as ImageIcon,
} from 'lucide-react';

export default function ProofClosureModal({ ticket, open, onClose, onConfirmClose }) {
  const [photoFile, setPhotoFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [closureNote, setClosureNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  if (!open || !ticket) return null;

  const handleFileChange = (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please upload an image file (JPG, PNG, or WebP).');
      return;
    }
    setError('');
    setPhotoFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const useDemoAfterPhoto = async () => {
    setError('');
    try {
      const samplePath =
        ticket.category === 'IT'
          ? '/uploads/demo-projector-after.svg'
          : ticket.category === 'Electrical'
            ? '/uploads/demo-ac-after.svg'
            : '/uploads/demo-clean-after.svg';
      const res = await fetch(samplePath);
      const blob = await res.blob();
      setPhotoFile(
        new File([blob], `verified-${ticket.ticketCode.toLowerCase()}.svg`, {
          type: blob.type || 'image/svg+xml',
        })
      );
      setPreviewUrl(samplePath);
      if (!closureNote) {
        setClosureNote(`Issue resolved in ${ticket.roomName} and verified working.`);
      }
    } catch {
      setError('Could not load sample photo. Choose an image from your device.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!photoFile) {
      setError('Please attach a repair ("After") proof photo before marking this complaint Resolved.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await onConfirmClose(ticket, { photoFile, closureNote });
      setPhotoFile(null);
      setPreviewUrl('');
      setClosureNote('');
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to resolve complaint.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="animate-fade-up w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Verified Closure</h2>
              <p className="text-xs text-slate-500">
                {ticket.ticketCode} · {ticket.department} · {ticket.roomName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700">
                Repair &ldquo;After&rdquo; Proof Photo <span className="text-rose-500">*</span>
              </label>
              <button
                type="button"
                onClick={useDemoAfterPhoto}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
              >
                <ImageIcon className="h-3.5 w-3.5" />
                Attach Demo Photo
              </button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(e) => handleFileChange(e.target.files?.[0])}
              className="hidden"
            />
            {previewUrl ? (
              <div className="relative overflow-hidden rounded-xl border border-emerald-300 bg-slate-100">
                <img src={previewUrl} alt="Repair proof" className="h-44 w-full object-cover" />
                <button
                  type="button"
                  onClick={() => {
                    setPhotoFile(null);
                    setPreviewUrl('');
                  }}
                  className="absolute right-2 top-2 rounded-full bg-slate-900/70 p-1.5 text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-6 py-8 text-center hover:border-blue-400 hover:bg-blue-50/40 cursor-pointer"
              >
                <UploadCloud className="h-7 w-7 text-slate-400 mb-1.5" />
                <p className="text-xs font-semibold text-slate-700">
                  Capture or upload repaired photo
                </p>
              </button>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Resolution Note
            </label>
            <textarea
              rows={2}
              value={closureNote}
              onChange={(e) => setClosureNote(e.target.value)}
              placeholder="Summarize what was fixed..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
            >
              <Camera className="h-4 w-4" />
              {submitting ? 'Saving...' : 'Mark Resolved'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
