import React, { useState } from 'react';
import { QrCode, Bell, LogOut, ShieldCheck, Mail, MessageSquare } from 'lucide-react';
import { formatRelativeTime } from '../utils/format';

export default function BrandHeader({
  user,
  notifications,
  onOpenQrStickers,
  onLogout,
}) {
  const [notifOpen, setNotifOpen] = useState(false);
  const isAdmin = user?.role === 'admin';
  const unreadCount = Math.min(9, notifications.length);

  return (
    <header className="sticky top-0 z-30 border-b border-blue-900/60 bg-[#0b1c40]/95 backdrop-blur text-white no-print">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        {/* Brand */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-500/20 border border-blue-300/25 shadow-sm">
            <img src="/icon.svg" alt="ScanFix" className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-base font-bold tracking-tight text-white">ScanFix</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-cyan-500/15 border border-cyan-400/30 px-2 py-0.5 text-[10px] font-semibold text-cyan-200">
                <ShieldCheck className="h-3 w-3" />
                {isAdmin ? 'Admin Portal' : 'Live Tracking'}
              </span>
            </div>
            <p className="truncate text-[11px] text-blue-200/70">
              Dr. Bmn College · 9 Floors
            </p>
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          {isAdmin && (
            <button
              type="button"
              onClick={onOpenQrStickers}
              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-300/25 bg-blue-950/60 px-3 py-1.5 text-xs font-medium text-blue-100 hover:bg-blue-900/70 hover:text-white transition-colors cursor-pointer"
              title="Generate & print room QR scanner stickers"
            >
              <QrCode className="h-4 w-4 text-cyan-300" />
              <span className="hidden sm:inline">QR Stickers</span>
            </button>
          )}

          {/* Notification Bell visible for BOTH Admin and Users who raised complaints! */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((o) => !o)}
              className="relative inline-flex h-8 w-8 items-center justify-center rounded-lg border border-blue-300/25 bg-blue-950/60 text-blue-100 hover:bg-blue-900/70 cursor-pointer"
              aria-label="Live notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>
            {notifOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setNotifOpen(false)} />
                <div className="absolute right-0 z-40 mt-2 w-80 sm:w-96 rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-xl">
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">
                        {isAdmin ? 'Campus Alert Feed' : 'Your Complaint Notifications'}
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        Live status updates &amp; resolutions
                      </p>
                    </div>
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 border border-emerald-200">
                      Live
                    </span>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <p className="p-4 text-xs text-slate-500 text-center">
                        No notifications yet.
                      </p>
                    ) : (
                      notifications.slice(0, 12).map((n) => (
                        <div key={n.id} className="px-4 py-3 hover:bg-slate-50">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                n.channel === 'WhatsApp'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-sky-50 text-sky-700'
                              }`}
                            >
                              {n.channel === 'WhatsApp' ? (
                                <MessageSquare className="h-2.5 w-2.5" />
                              ) : (
                                <Mail className="h-2.5 w-2.5" />
                              )}
                              {n.channel}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {formatRelativeTime(n.createdAt)}
                            </span>
                          </div>
                          <p className="mt-1 text-xs font-semibold text-slate-900">{n.title}</p>
                          <p className="mt-0.5 text-[11px] text-slate-600">{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* User pill */}
          <div className="hidden sm:flex items-center gap-2 rounded-lg border border-blue-300/20 bg-blue-950/60 px-2.5 py-1">
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-500 text-[11px] font-bold text-white">
              {user?.name?.charAt(0) || 'U'}
            </div>
            <div className="leading-tight">
              <p className="text-xs font-semibold text-white">{user?.name}</p>
              <p className="text-[10px] text-blue-200/75 truncate max-w-[160px]">{user?.email}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1 rounded-lg border border-blue-300/25 bg-blue-950/60 px-2.5 py-1.5 text-xs font-medium text-blue-100 hover:bg-rose-500/20 hover:text-rose-200 hover:border-rose-400/40 transition-colors cursor-pointer"
            title="Sign out"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden md:inline">Sign out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
