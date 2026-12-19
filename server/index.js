import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { GOOGLE_CLIENT_ID, FRONTEND_URL, PORT, ROOT_DIR, UPLOADS_DIR } from './config.js';
import { getStorageMode, initDb } from './db/store.js';
import { ensureUploadsDir, getMediaStorageMode } from './services/media.js';
import { getAiMode } from './services/aiTriage.js';
import { startSlaCron } from './services/alerts.js';
import authRoutes from './routes/auth.js';
import roomsRoutes from './routes/rooms.js';
import ticketsRoutes from './routes/tickets.js';
import analyticsRoutes from './routes/analytics.js';

ensureUploadsDir();
initDb(false);
// Background SLA cron only makes sense on a long-running server, not serverless.
if (!process.env.VERCEL) startSlaCron();

const app = express();
app.use(
  cors({
    origin: [
      FRONTEND_URL,
      'http://localhost:5173',
      'http://127.0.0.1:5173',
      'http://localhost:4000',
      'http://127.0.0.1:4000',
    ],
    credentials: true,
  })
);
app.use(express.json({ limit: '10mb' }));
app.use('/uploads', express.static(UPLOADS_DIR));

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    service: 'ScanFix API Gateway',
    aiMode: getAiMode(),
    googleAuth: GOOGLE_CLIENT_ID ? 'Google OAuth Live' : 'Local Google Account Picker',
    storageMode: getStorageMode(),
    mediaMode: getMediaStorageMode(),
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/rooms', roomsRoutes);
app.use('/api/tickets', ticketsRoutes);
app.use('/api/analytics', analyticsRoutes);

const distDir = path.join(ROOT_DIR, 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) {
      return next();
    }
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.use((err, req, res, _next) => {
  console.error('[server error]', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
  });
});

// On serverless (Vercel) the platform invokes the exported app directly,
// so we must NOT bind a port there.
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`\n  ScanFix API running at http://localhost:${PORT}`);
    console.log(`  AI Engine : ${getAiMode()}`);
    console.log(`  Auth      : ${GOOGLE_CLIENT_ID ? 'Google OAuth 2.0 (Live)' : 'Local Google Picker (Set GOOGLE_CLIENT_ID for live OAuth)'}`);
    console.log(`  Database  : ${getStorageMode()}`);
    console.log(`  Media       : ${getMediaStorageMode()}\n`);
  });
}

export default app;
