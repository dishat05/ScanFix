# ScanFix — AI-Powered, QR-Enabled Campus Maintenance & Grievance Resolution Platform

Built for **PS-04: Campus Complaint Management • Tantra Utsav 2026–27 (Timeverse Hackathon)**
- **College:** Dr. Bmn College Of Home Science
- **Team:** Disha More & Ashwini Pardhi

---

## Key Features Implemented

1. **Scan Room QR (Under 30 Seconds):**
   - Live browser camera QR scanner (`html5-qrcode`) + 1-tap demo QR stickers + manual Block/Floor/Room dropdown fallback.
   - Printable Campus Room QR Sticker Sheet (real scannable QR codes via `qrcode`) — print straight from the app!
2. **AI Triage Engine (Gemini Multimodal API + Local Fallback):**
   - Detects issue category (`IT`, `Electrical`, `Housekeeping`, `Plumbing`, `Furniture`), rates severity (`Low`, `Medium`, `High`, `Critical`), filters spam, and auto-routes to the right maintenance team.
   - Uses a live multimodal **vision** model (`gemini-3.5-flash-lite` by default, override via `GEMINI_MODEL`) when a `GEMINI_API_KEY` is set — it examines the uploaded **photo first** to classify the object and defect, then uses the note to refine. Falls back to a deterministic text heuristic when no key is configured, so the demo still runs with zero external setup.
3. **Duplicate Clustering:**
   - Automatically merges repeat reports for the same room/asset into the active priority ticket, preventing admin queue flooding and letting students upvote/follow existing issues.
4. **Smart Dispatch & Live SLA:**
   - Live ticking SLA countdown timers (`Critical: 2h`, `High: 6h`, `Medium: 24h`, `Low: 48h`) and automatic overdue cron escalation alerts.
5. **Verified Closure (Before / After Proof Photos):**
   - Technicians must upload a mandatory repair (**"After"**) proof photo before closing any ticket (`Reported → Assigned → Resolved`).
   - Triggers Alert Engine notifications (WhatsApp & Email webhook dispatch log).
6. **JWT RBAC + Quick Role Switcher for Judges:**
   - **Student / Staff (PWA):** QR reporting, AI triage result card, live status timeline, duplicate upvoting.
   - **Technician Portal:** Deduplicated SLA queue with upfront photo & room context, accept/assign actions, mandatory proof-photo closure.
   - **Admin Analytics Portal:** SLA compliance, average turnaround, duplicates merged, overdue escalations, interactive **Campus Fault Heatmap**, category fault chart, and Alert Engine webhook log.

---

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. (Optional) Configure external keys in .env
copy .env.example .env

# 3. Start both API (port 4000) and React PWA (port 5173)
npm run dev
```

Or build & serve production bundle from Express on a single port:

```bash
npm run build
npm start
# Open http://localhost:4000
```

Reset demo database anytime:

```bash
npm run seed
```

---

## Demo Accounts (Password: `scanfix123`)

| Role | Email | Portal |
| :--- | :--- | :--- |
| **Student** | `student@scanfix.edu` | QR report form, live tracking, upvoting |
| **Staff (IT)** | `staff@scanfix.edu` | Deduplicated SLA queue, proof-photo closure |
| **Admin** | `admin@scanfix.edu` | Campus Heatmap, escalations, analytics, webhook log |

---

## Core REST API Endpoints (TRD Section 3.3)

| Method & Endpoint | Description |
| :--- | :--- |
| `POST /api/auth/login` | Issues JWT tokens for Student, Staff, or Admin roles |
| `GET /api/rooms` | Lists campus rooms for manual fallback & QR sticker generator |
| `GET /api/rooms/:qrCodeId` | Auto-resolves Block, Floor, and Room ID from scanned QR code |
| `POST /api/tickets` | Accepts photo + note; runs AI triage, spam filter, dedup, auto-routing |
| `GET /api/tickets` | Filterable tickets for Student live tracking & Staff/Admin SLA queues |
| `POST /api/tickets/:id/upvote` | Upvote / follow a clustered room issue |
| `PATCH /api/tickets/:id/status` | Updates lifecycle (`Reported → Assigned → Resolved`), requires proof photo |
| `GET /api/analytics/heatmap` | Aggregated fault counts by room/building & SLA compliance metrics |
| `GET /api/analytics/notifications` | Alert Engine WhatsApp & Email webhook dispatch logs |
| `POST /api/analytics/check-sla` | Triggers immediate SLA overdue escalation cron check |

PostgreSQL schema is provided in [db/schema.sql](db/schema.sql).
