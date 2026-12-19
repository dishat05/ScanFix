import fs from 'fs';
import { DATA_DIR, DATABASE_URL, DB_FILE } from '../config.js';
import { buildSeedDatabase } from './seedData.js';
import { generateDemoMedia } from './generateDemoMedia.js';

let memoryCache = null;

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function getStorageMode() {
  return DATABASE_URL
    ? 'PostgreSQL (configured via DATABASE_URL) + Local Snapshot'
    : 'Local Persistent JSON Store (db/schema.sql ready for PostgreSQL)';
}

export function initDb(forceReset = false) {
  ensureDataDir();
  generateDemoMedia();

  if (forceReset || !fs.existsSync(DB_FILE)) {
    const seeded = buildSeedDatabase();
    fs.writeFileSync(DB_FILE, JSON.stringify(seeded, null, 2), 'utf8');
    memoryCache = seeded;
    return seeded;
  }

  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    memoryCache = JSON.parse(raw);
    return memoryCache;
  } catch {
    const seeded = buildSeedDatabase();
    fs.writeFileSync(DB_FILE, JSON.stringify(seeded, null, 2), 'utf8');
    memoryCache = seeded;
    return seeded;
  }
}

export function readDb() {
  if (!memoryCache) {
    return initDb(false);
  }
  return memoryCache;
}

export function updateDb(mutator) {
  const current = readDb();
  const next = mutator(current) || current;
  ensureDataDir();
  fs.writeFileSync(DB_FILE, JSON.stringify(next, null, 2), 'utf8');
  memoryCache = next;
  return next;
}
