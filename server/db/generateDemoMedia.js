import fs from 'fs';
import path from 'path';
import { UPLOADS_DIR } from '../config.js';

function makePhotoSvg({ bg1, bg2, accent, badge, badgeBg, title, subtitle, scene }) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 520" width="800" height="520">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${bg1}"/>
      <stop offset="100%" stop-color="${bg2}"/>
    </linearGradient>
    <linearGradient id="vignette" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="55%" stop-color="#0f172a" stop-opacity="0"/>
      <stop offset="100%" stop-color="#0f172a" stop-opacity="0.72"/>
    </linearGradient>
  </defs>
  <rect width="800" height="520" fill="url(#bg)"/>
  <g opacity="0.14">
    <path d="M0 130H800M0 260H800M0 390H800M160 0V520M320 0V520M480 0V520M640 0V520" stroke="${accent}" stroke-width="1"/>
  </g>
  ${scene}
  <rect width="800" height="520" fill="url(#vignette)"/>
  <g transform="translate(28, 28)">
    <rect width="192" height="38" rx="19" fill="${badgeBg}"/>
    <text x="96" y="24" text-anchor="middle" fill="#ffffff" font-family="system-ui, -apple-system, sans-serif" font-size="14" font-weight="700" letter-spacing="0.6">${badge}</text>
  </g>
  <g transform="translate(32, 434)">
    <text x="0" y="0" fill="#ffffff" font-family="system-ui, -apple-system, sans-serif" font-size="26" font-weight="700">${title}</text>
    <text x="0" y="30" fill="#e2e8f0" font-family="system-ui, -apple-system, sans-serif" font-size="16" font-weight="500">${subtitle}</text>
  </g>
</svg>`;
}

const DEMO_PHOTOS = {
  'demo-projector-before.svg': makePhotoSvg({
    bg1: '#1e293b',
    bg2: '#334155',
    accent: '#94a3b8',
    badge: 'BEFORE · FAULT',
    badgeBg: '#e11d48',
    title: 'Ceiling Projector — No HDMI Signal',
    subtitle: 'Block A · Lecture Hall 101 · Captured via ScanFix QR',
    scene: `
      <rect x="378" y="0" width="44" height="115" fill="#475569"/>
      <rect x="260" y="110" width="280" height="92" rx="18" fill="#cbd5e1"/>
      <rect x="280" y="130" width="120" height="52" rx="8" fill="#334155"/>
      <circle cx="475" cy="156" r="32" fill="#0f172a" stroke="#64748b" stroke-width="6"/>
      <circle cx="475" cy="156" r="14" fill="#ef4444" opacity="0.8"/>
      <rect x="210" y="238" width="380" height="145" rx="8" fill="#0f172a" stroke="#64748b" stroke-width="4"/>
      <text x="400" y="304" text-anchor="middle" fill="#fda4af" font-family="monospace" font-size="26" font-weight="700">NO SIGNAL · HDMI 1</text>
      <text x="400" y="338" text-anchor="middle" fill="#94a3b8" font-family="sans-serif" font-size="15">Check cable connection or source input</text>
    `,
  }),
  'demo-projector-after.svg': makePhotoSvg({
    bg1: '#0f2f38',
    bg2: '#134e4a',
    accent: '#5eead4',
    badge: 'AFTER · VERIFIED',
    badgeBg: '#059669',
    title: 'Projector Restored & Tested',
    subtitle: 'HDMI coupler replaced · Live display verified',
    scene: `
      <rect x="378" y="0" width="44" height="115" fill="#1e293b"/>
      <rect x="260" y="110" width="280" height="92" rx="18" fill="#e2e8f0"/>
      <circle cx="475" cy="156" r="32" fill="#0f172a" stroke="#14b8a6" stroke-width="6"/>
      <circle cx="475" cy="156" r="14" fill="#2dd4bf"/>
      <rect x="210" y="238" width="380" height="145" rx="8" fill="#ecfdf5" stroke="#10b981" stroke-width="4"/>
      <circle cx="400" cy="296" r="30" fill="#10b981"/>
      <path d="M385 296L396 307L417 285" stroke="#ffffff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <text x="400" y="352" text-anchor="middle" fill="#065f46" font-family="sans-serif" font-size="18" font-weight="700">1080p Signal Active · Ready for Lecture</text>
    `,
  }),
  'demo-pipe-before.svg': makePhotoSvg({
    bg1: '#1e3a5f',
    bg2: '#0f172a',
    accent: '#60a5fa',
    badge: 'BEFORE · FAULT',
    badgeBg: '#e11d48',
    title: 'Basin Drain Pipe Active Leak',
    subtitle: 'Block C · Girls Washroom 1F · Slip hazard reported',
    scene: `
      <rect x="170" y="95" width="460" height="28" rx="14" fill="#cbd5e1"/>
      <rect x="345" y="123" width="110" height="105" rx="12" fill="#94a3b8"/>
      <rect x="330" y="210" width="140" height="26" rx="8" fill="#e11d48"/>
      <path d="M368 238 C355 275 385 295 368 320 C350 295 380 275 368 238Z" fill="#38bdf8"/>
      <path d="M405 244 C392 290 425 320 405 348 C385 320 418 290 405 244Z" fill="#7dd3fc"/>
      <path d="M442 238 C432 268 455 288 442 308 C429 288 452 268 442 238Z" fill="#38bdf8"/>
      <ellipse cx="400" cy="368" rx="190" ry="26" fill="#0ea5e9" opacity="0.55"/>
    `,
  }),
  'demo-wifi-before.svg': makePhotoSvg({
    bg1: '#2e1065',
    bg2: '#1e1b4b',
    accent: '#a78bfa',
    badge: 'BEFORE · FAULT',
    badgeBg: '#d97706',
    title: 'Access Point Offline (Red LOS LED)',
    subtitle: 'Block B · Computer Lab 1 · 38 systems impacted',
    scene: `
      <rect x="230" y="220" width="340" height="90" rx="18" fill="#f1f5f9"/>
      <rect x="260" y="110" width="14" height="115" rx="7" fill="#cbd5e1"/>
      <rect x="526" y="110" width="14" height="115" rx="7" fill="#cbd5e1"/>
      <circle cx="290" cy="265" r="10" fill="#22c55e"/>
      <circle cx="330" cy="265" r="10" fill="#ef4444"/>
      <circle cx="370" cy="265" r="10" fill="#ef4444" opacity="0.6"/>
      <circle cx="410" cy="265" r="10" fill="#94a3b8"/>
      <path d="M458 280L486 250M458 250L486 280" stroke="#e11d48" stroke-width="6" stroke-linecap="round"/>
      <path d="M325 140 A110 110 0 0 1 475 140" stroke="#f87171" stroke-width="6" fill="none" stroke-dasharray="10 10"/>
    `,
  }),
  'demo-light-before.svg': makePhotoSvg({
    bg1: '#292524',
    bg2: '#1c1917',
    accent: '#fbbf24',
    badge: 'BEFORE · FAULT',
    badgeBg: '#d97706',
    title: 'Switchboard Sparking & Flickering LED',
    subtitle: 'Block B · Biochemistry Lab · Safety alert',
    scene: `
      <rect x="190" y="110" width="420" height="28" rx="10" fill="#fef08a" opacity="0.45"/>
      <rect x="330" y="210" width="140" height="150" rx="16" fill="#e2e8f0" stroke="#94a3b8" stroke-width="4"/>
      <rect x="362" y="242" width="28" height="44" rx="4" fill="#334155"/>
      <rect x="410" y="242" width="28" height="44" rx="4" fill="#334155"/>
      <path d="M398 205 L380 245 L408 245 L392 292" stroke="#f59e0b" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <circle cx="400" cy="246" r="56" fill="#fbbf24" opacity="0.22"/>
    `,
  }),
  'demo-chair-before.svg': makePhotoSvg({
    bg1: '#3f2e21',
    bg2: '#1c1917',
    accent: '#d6a273',
    badge: 'BEFORE · FAULT',
    badgeBg: '#0284c7',
    title: 'Broken Lecture Desk Hinge & Armrest',
    subtitle: 'Block A · Smart Classroom 102 · Row 3 Seat 4',
    scene: `
      <rect x="260" y="130" width="230" height="28" rx="8" fill="#b45309"/>
      <rect x="260" y="158" width="22" height="190" fill="#78350f"/>
      <rect x="468" y="158" width="22" height="140" fill="#78350f"/>
      <rect x="260" y="240" width="240" height="24" rx="6" fill="#d97706" transform="rotate(8 380 250)"/>
      <path d="M475 295 L535 345" stroke="#fbbf24" stroke-width="10" stroke-linecap="round"/>
      <circle cx="478" cy="296" r="14" fill="#e11d48"/>
    `,
  }),
  'demo-washroom-before.svg': makePhotoSvg({
    bg1: '#1f2937',
    bg2: '#111827',
    accent: '#34d399',
    badge: 'BEFORE · FAULT',
    badgeBg: '#d97706',
    title: 'Sanitation & Overflowing Dustbin',
    subtitle: 'Block C · Girls Washroom 2F · Urgent housekeeping',
    scene: `
      <rect x="315" y="185" width="170" height="175" rx="16" fill="#64748b"/>
      <rect x="300" y="170" width="200" height="22" rx="8" fill="#94a3b8"/>
      <circle cx="360" cy="155" r="24" fill="#e2e8f0"/>
      <circle cx="405" cy="142" r="26" fill="#cbd5e1"/>
      <circle cx="445" cy="158" r="20" fill="#f1f5f9"/>
      <path d="M350 112 Q355 95 348 80 M400 102 Q408 84 398 68 M445 118 Q452 98 442 82" stroke="#a3e635" stroke-width="5" stroke-linecap="round" fill="none"/>
    `,
  }),
  'demo-ac-before.svg': makePhotoSvg({
    bg1: '#0c4a6e',
    bg2: '#0f172a',
    accent: '#38bdf8',
    badge: 'BEFORE · FAULT',
    badgeBg: '#e11d48',
    title: 'Split AC Not Cooling & Water Dripping',
    subtitle: 'Block A · Seminar Hall · Event scheduled today',
    scene: `
      <rect x="190" y="120" width="420" height="125" rx="18" fill="#f8fafc"/>
      <rect x="220" y="205" width="360" height="16" rx="4" fill="#334155"/>
      <circle cx="555" cy="160" r="9" fill="#ef4444"/>
      <text x="240" y="168" fill="#0f172a" font-family="monospace" font-size="22" font-weight="700">E4 · 29°C</text>
      <path d="M310 250 C300 285 322 305 310 326 C298 305 320 285 310 250Z" fill="#38bdf8"/>
      <path d="M460 255 C450 295 472 315 460 338 C448 315 470 295 460 255Z" fill="#7dd3fc"/>
    `,
  }),
  'demo-ac-after.svg': makePhotoSvg({
    bg1: '#064e3b',
    bg2: '#0f172a',
    accent: '#34d399',
    badge: 'AFTER · VERIFIED',
    badgeBg: '#059669',
    title: 'AC Filter Cleaned & Drain Cleared',
    subtitle: 'Cooling at 22°C · Zero condensation leak',
    scene: `
      <rect x="190" y="120" width="420" height="125" rx="18" fill="#f8fafc"/>
      <rect x="220" y="205" width="360" height="16" rx="4" fill="#10b981"/>
      <circle cx="555" cy="160" r="9" fill="#10b981"/>
      <text x="240" y="168" fill="#065f46" font-family="monospace" font-size="22" font-weight="700">OK · 22°C</text>
      <path d="M260 270 Q310 305 360 270 M400 270 Q450 305 500 270" stroke="#5eead4" stroke-width="6" stroke-linecap="round" fill="none"/>
      <circle cx="400" cy="340" r="24" fill="#10b981"/>
      <path d="M388 340L396 348L413 331" stroke="#ffffff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    `,
  }),
  'demo-clean-after.svg': makePhotoSvg({
    bg1: '#064e3b',
    bg2: '#134e4a',
    accent: '#6ee7b7',
    badge: 'AFTER · VERIFIED',
    badgeBg: '#059669',
    title: 'Area Sanitized & Inspection Complete',
    subtitle: 'Fresh liners installed · Verified by supervisor',
    scene: `
      <circle cx="400" cy="235" r="88" fill="#10b981" opacity="0.22"/>
      <circle cx="400" cy="235" r="58" fill="#10b981"/>
      <path d="M372 235L391 254L430 214" stroke="#ffffff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <path d="M265 180L275 200L295 210L275 220L265 240L255 220L235 210L255 200Z" fill="#a7f3d0"/>
      <path d="M535 160L542 175L557 182L542 189L535 204L528 189L513 182L528 175Z" fill="#6ee7b7"/>
    `,
  }),
};

export function generateDemoMedia() {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  for (const [filename, content] of Object.entries(DEMO_PHOTOS)) {
    const filePath = path.join(UPLOADS_DIR, filename);
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, content, 'utf8');
    }
  }
}
