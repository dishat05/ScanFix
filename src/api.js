const TOKEN_KEY = 'scanfix_jwt_token';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function setStoredToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request(path, options = {}) {
  const token = getStoredToken();
  const headers = { ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;

  const isFormData = options.body instanceof FormData;
  if (!isFormData && options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(path, {
    ...options,
    headers,
    credentials: 'include', // Send & receive HTTP-only session cookie
    body:
      isFormData || typeof options.body === 'string'
        ? options.body
        : options.body
          ? JSON.stringify(options.body)
          : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  health: () => request('/api/health'),
  authConfig: () => request('/api/auth/config'),
  login: (payload) => request('/api/auth/login', { method: 'POST', body: payload }),
  googleLogin: (payload) => request('/api/auth/google', { method: 'POST', body: payload }),
  simpleGoogleLogin: (payload) => request('/api/auth/simple-login', { method: 'POST', body: payload }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),
  me: () => request('/api/auth/me'),
  getRooms: () => request('/api/rooms'),
  lookupRoomByQr: (qrCodeId) => request(`/api/rooms/${encodeURIComponent(qrCodeId)}`),
  getTickets: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
    });
    return request(`/api/tickets${qs.toString() ? `?${qs}` : ''}`);
  },
  getTicketDetail: (id) => request(`/api/tickets/${id}`),
  submitPublicTicket: (formData) =>
    request('/api/tickets/public', { method: 'POST', body: formData }),
  createTicket: (formData) => request('/api/tickets', { method: 'POST', body: formData }),
  updateTicketStatus: (id, formData) =>
    request(`/api/tickets/${id}/status`, { method: 'PATCH', body: formData }),
  getHeatmapAnalytics: () => request('/api/analytics/heatmap'),
  getMonthlyReport: (month = '') =>
    request(`/api/analytics/monthly-report${month ? `?month=${encodeURIComponent(month)}` : ''}`),
  downloadMonthlyReportCsv: async (month = '') => {
    const token = getStoredToken();
    const url = `/api/analytics/monthly-report/csv${month ? `?month=${encodeURIComponent(month)}` : ''}`;
    const res = await fetch(url, {
      credentials: 'include',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new Error('Failed to export CSV report.');
    const blob = await res.blob();
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `ScanFix-Report-${month || 'latest'}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  },
  getNotifications: () => request('/api/analytics/notifications'),
  triggerSlaCheck: () => request('/api/analytics/check-sla', { method: 'POST' }),
};
