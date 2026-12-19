import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const ROOT_DIR = path.resolve(__dirname, '..');

// Serverless hosts (Vercel) expose a read-only filesystem; only /tmp is writable.
// Redirect runtime data & uploads there so writes succeed instead of throwing EROFS.
const SERVERLESS = Boolean(process.env.VERCEL);
const WRITABLE_DIR = SERVERLESS ? path.join('/tmp', 'scanfix') : __dirname;

export const UPLOADS_DIR = path.join(WRITABLE_DIR, 'uploads');
export const DATA_DIR = path.join(WRITABLE_DIR, 'data');
export const DB_FILE = path.join(DATA_DIR, 'db.json');

export const PORT = Number(process.env.PORT || 4000);
export const NODE_ENV = process.env.NODE_ENV || 'development';
export const IS_PRODUCTION = NODE_ENV === 'production';
export const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';
export const BACKEND_URL = process.env.BACKEND_URL || `http://localhost:${PORT}`;

export const JWT_SECRET =
  process.env.JWT_SECRET || 'scanfix-bmn-college-dev-secret-change-in-prod';

export const ADMIN_LOGIN_ID = (process.env.ADMIN_LOGIN_ID || 'bmn@123').toLowerCase();
export const ADMIN_LOGIN_PASSWORD = process.env.ADMIN_LOGIN_PASSWORD || 'college@123';
export const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';
export const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || '';
export const SESSION_COOKIE_NAME = 'scanfix_session';

export const GEMINI_API_KEY = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';
export const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
export const DATABASE_URL = process.env.DATABASE_URL || '';
export const CLOUDINARY_CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME || '';
export const CLOUDINARY_API_KEY = process.env.CLOUDINARY_API_KEY || '';
export const CLOUDINARY_API_SECRET = process.env.CLOUDINARY_API_SECRET || '';
export const WHATSAPP_WEBHOOK_URL = process.env.WHATSAPP_WEBHOOK_URL || '';
export const EMAIL_WEBHOOK_URL = process.env.EMAIL_WEBHOOK_URL || '';
export const SMS_WEBHOOK_URL = process.env.SMS_WEBHOOK_URL || '';
export const FAST2SMS_API_KEY = process.env.FAST2SMS_API_KEY || '';
export const FAST2SMS_ROUTE = process.env.FAST2SMS_ROUTE || 'otp';
export const TWILIO_ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID || '';
export const TWILIO_AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN || '';
export const TWILIO_FROM_NUMBER = process.env.TWILIO_FROM_NUMBER || '';
export const SMTP_HOST = process.env.SMTP_HOST || '';
export const SMTP_PORT = Number(process.env.SMTP_PORT || 465);
export const SMTP_USER = process.env.SMTP_USER || '';
export const SMTP_PASS = process.env.SMTP_PASS || '';
export const SMTP_FROM = process.env.SMTP_FROM || '';

export const TOTAL_FLOORS = 9;

export const DEPARTMENTS = [
  'Junior College HMN',
  'B.Sc Home Science',
  'Nutrition',
  'Textile',
  'BCA / BSc-IT',
  'Law',
  'Polytechnic',
  'Nursing',
  'Library',
  'Human Development',
  'Shared',
];

export const FLOOR_LABELS = {
  1: 'Floor 1 — Junior College HMN',
  2: 'Floor 2 — B.Sc Home Science',
  3: 'Floor 3 — Nutrition',
  4: 'Floor 4 — Textile',
  5: 'Floor 5 — BCA / BSc-IT',
  6: 'Floor 6 — Law & Polytechnic',
  7: 'Floor 7 — Nursing',
  8: 'Floor 8 — Library',
  9: 'Floor 9 — Human Development',
};

export const CATEGORIES = ['IT', 'Electrical', 'Housekeeping', 'Plumbing', 'Furniture'];
export const SEVERITIES = ['Low', 'Medium', 'High', 'Critical'];

export const SLA_HOURS_BY_SEVERITY = {
  Critical: 2,
  High: 6,
  Medium: 24,
  Low: 48,
};

export const TEAM_LABELS = {
  IT: 'IT & Network Support',
  Electrical: 'Electrical Maintenance',
  Housekeeping: 'Housekeeping & Sanitation',
  Plumbing: 'Plumbing & Water Works',
  Furniture: 'Carpentry & Furniture',
};
