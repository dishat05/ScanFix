import React, { useCallback, useEffect, useState } from 'react';
import { api, getStoredToken, setStoredToken } from './api';
import BrandHeader from './components/BrandHeader';
import LoginView from './views/LoginView';
import PublicReportView from './views/PublicReportView';
import PortalView from './views/PortalView';
import AdminView from './views/AdminView';
import TicketDetailDrawer from './components/TicketDetailDrawer';
import ProofClosureModal from './components/ProofClosureModal';
import QrStickersModal from './components/QrStickersModal';
import ToastStack from './components/Toast';

export default function App() {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);
  const [rooms, setRooms] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [detailTicketId, setDetailTicketId] = useState(null);
  const [proofModalTicket, setProofModalTicket] = useState(null);
  const [qrStickersOpen, setQrStickersOpen] = useState(false);

  // If URL has ?scan=BMN-... open the no-login QR complaint form immediately!
  const [initialScanCode] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('scan') || params.get('qr') || '';
  });
  const [publicScanMode, setPublicScanMode] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return Boolean(params.get('scan') || params.get('qr'));
  });

  const [toasts, setToasts] = useState([]);

  const pushToast = useCallback((toast) => {
    const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [{ id, ...toast }, ...prev].slice(0, 4));
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 5200);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const refreshWorkspace = useCallback(async (currentUser) => {
    if (!currentUser) return;
    const tasks = [api.getRooms(), api.getTickets(), api.getNotifications()];
    if (currentUser.role === 'admin') {
      tasks.push(api.getHeatmapAnalytics());
    }
    const [roomsRes, ticketsRes, notifRes, analyticsRes] = await Promise.all(tasks);
    setRooms(roomsRes.rooms || []);
    setTickets(ticketsRes.tickets || []);
    setNotifications(notifRes?.notifications || []);
    setAnalytics(analyticsRes || null);
    setUser(currentUser);
  }, []);

  // Auto-refresh live tracking & notifications every 20 seconds
  useEffect(() => {
    if (!user) return undefined;
    const timer = setInterval(() => {
      refreshWorkspace(user).catch(() => {});
    }, 20000);
    return () => clearInterval(timer);
  }, [user, refreshWorkspace]);

  useEffect(() => {
    let mounted = true;
    async function bootstrap() {
      try {
        const me = await api.me(); // Restores session via HTTP-only cookie OR Bearer token
        if (mounted) await refreshWorkspace(me.user);
      } catch {
        setStoredToken('');
        if (mounted) setUser(null);
      } finally {
        if (mounted) setBooting(false);
      }
    }
    bootstrap();
    return () => {
      mounted = false;
    };
  }, [refreshWorkspace]);

  const handleAuthenticated = async (authRes) => {
    setStoredToken(authRes.token);
    setPublicScanMode(false);
    await refreshWorkspace(authRes.user);
    pushToast({
      type: 'success',
      title: `Signed in as ${authRes.user.name}`,
      message:
        authRes.user.role === 'admin'
          ? 'Full Admin access enabled.'
          : 'You can raise complaints and track their status.',
    });
  };

  const handleLogout = async () => {
    try {
      await api.logout(); // Clears HTTP-only session cookie on backend
    } catch {
      // Ignore network errors during sign-out cleanup
    }
    setStoredToken('');
    setUser(null);
    setDetailTicketId(null);
    setProofModalTicket(null);
    setNotifications([]);
    setAnalytics(null);
    pushToast({
      type: 'info',
      title: 'Signed out',
      message: 'Your session has been cleared.',
    });
  };

  const handleTicketCreated = async (res) => {
    await refreshWorkspace(user);
    pushToast({
      type: 'success',
      title: res.duplicateMerged
        ? `Merged into ${res.ticket.ticketCode}`
        : `Complaint Submitted: ${res.ticket.ticketCode}`,
      message: 'Track progress anytime from your list.',
    });
  };

  const handleAcceptTicket = async (ticket) => {
    try {
      const formData = new FormData();
      formData.append('status', 'Assigned');
      await api.updateTicketStatus(ticket.id, formData);
      await refreshWorkspace(user);
      if (detailTicketId === ticket.id) {
        setDetailTicketId(null);
        setTimeout(() => setDetailTicketId(ticket.id), 30);
      }
      pushToast({
        type: 'success',
        title: `${ticket.ticketCode} Assigned`,
        message: 'Status moved to Assigned.',
      });
    } catch (err) {
      pushToast({ type: 'error', title: 'Update failed', message: err.message });
    }
  };

  const handleConfirmProofClosure = async (ticket, { photoFile, closureNote }) => {
    const formData = new FormData();
    formData.append('status', 'Resolved');
    formData.append('closureNote', closureNote || '');
    formData.append('afterPhoto', photoFile);
    const res = await api.updateTicketStatus(ticket.id, formData);
    await refreshWorkspace(user);
    if (detailTicketId === ticket.id) {
      setDetailTicketId(null);
      setTimeout(() => setDetailTicketId(ticket.id), 30);
    }
    pushToast({
      type: 'success',
      title: `Resolved: ${res.ticket.ticketCode}`,
      message: 'Verified with After proof photo. Reporter notified.',
    });
  };

  const handleTriggerSlaCheck = async () => {
    try {
      const res = await api.triggerSlaCheck();
      await refreshWorkspace(user);
      pushToast({
        type: res.escalatedCount > 0 ? 'warning' : 'info',
        title: 'SLA Check Complete',
        message:
          res.escalatedCount > 0
            ? `Escalated ${res.escalatedCount}: ${res.escalatedTickets.join(', ')}`
            : 'All overdue complaints are already flagged.',
      });
    } catch (err) {
      pushToast({ type: 'error', title: 'SLA check failed', message: err.message });
    }
  };

  if (booting) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#060f24] via-[#0b1c40] to-[#0f2957]">
        <div className="text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500/20 border border-blue-300/25 animate-pulse">
            <img src="/icon.svg" alt="ScanFix" className="h-8 w-8" />
          </div>
          <p className="text-sm font-medium text-blue-100">Loading ScanFix...</p>
        </div>
      </div>
    );
  }

  // Public NO-LOGIN QR complaint page (when scanning a room QR sticker or clicking Scan button)
  if (!user && publicScanMode) {
    return (
      <>
        <PublicReportView
          initialScanCode={initialScanCode}
          onGoToLogin={() => setPublicScanMode(false)}
        />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  if (!user) {
    return (
      <>
        <LoginView
          onAuthenticated={handleAuthenticated}
          onOpenPublicScan={() => setPublicScanMode(true)}
        />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  const isAdmin = user.role === 'admin';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <BrandHeader
        user={user}
        notifications={notifications}
        onOpenQrStickers={() => setQrStickersOpen(true)}
        onLogout={handleLogout}
      />

      <main className="flex-1 pb-12">
        {isAdmin ? (
          <AdminView
            user={user}
            analytics={analytics}
            tickets={tickets}
            onOpenDetail={setDetailTicketId}
            onAcceptTicket={handleAcceptTicket}
            onOpenProofModal={setProofModalTicket}
            onTriggerSlaCheck={handleTriggerSlaCheck}
            onOpenQrStickers={() => setQrStickersOpen(true)}
            onPushToast={pushToast}
          />
        ) : (
          <PortalView
            user={user}
            rooms={rooms}
            tickets={tickets}
            notifications={notifications}
            onTicketCreated={handleTicketCreated}
            onOpenDetail={setDetailTicketId}
            onPushToast={pushToast}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-4 text-center text-[11px] text-slate-500 no-print">
        © 2026 ScanFix · Dr. Bmn College Of Home Science
      </footer>

      <TicketDetailDrawer
        ticketId={detailTicketId}
        user={user}
        onClose={() => setDetailTicketId(null)}
        onAcceptTicket={isAdmin ? handleAcceptTicket : null}
        onOpenProofModal={isAdmin ? setProofModalTicket : null}
      />

      {isAdmin && (
        <>
          <ProofClosureModal
            key={proofModalTicket?.id || 'proof-none'}
            ticket={proofModalTicket}
            open={Boolean(proofModalTicket)}
            onClose={() => setProofModalTicket(null)}
            onConfirmClose={handleConfirmProofClosure}
          />
          <QrStickersModal
            open={qrStickersOpen}
            rooms={rooms}
            onClose={() => setQrStickersOpen(false)}
          />
        </>
      )}

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
