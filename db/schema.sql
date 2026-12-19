-- ScanFix PostgreSQL Schema — BMN College Multi-Department Edition
-- Single building with 5 Departments + Shared Campus Areas + PRN Roster Verification

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  google_sub TEXT UNIQUE,
  picture TEXT,
  auth_provider TEXT NOT NULL DEFAULT 'credentials',
  role TEXT NOT NULL CHECK (role IN ('user', 'portal', 'admin')),
  sub_role TEXT, -- 'student', 'teacher', 'staff', 'hod', 'principal'
  department TEXT, -- 'Nursing', 'Law', 'Technology', 'Human Development', 'Food Science & Nutrition', 'Shared', NULL
  program TEXT, -- e.g. 'BSc-IT', 'BCA', 'B.Sc Nursing', 'LLB'
  roll_no TEXT, -- PRN / Roll Number for students
  is_super_admin BOOLEAN NOT NULL DEFAULT FALSE,
  team TEXT, -- Maintenance team if applicable: 'IT', 'Electrical', 'Housekeeping', 'Plumbing', 'Furniture'
  active BOOLEAN NOT NULL DEFAULT TRUE,
  phone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS roster (
  id TEXT PRIMARY KEY,
  roll_no TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  department TEXT NOT NULL,
  program TEXT NOT NULL,
  member_type TEXT NOT NULL CHECK (member_type IN ('student', 'teacher', 'staff')),
  year TEXT,
  status TEXT NOT NULL CHECK (status IN ('Active', 'Registered', 'Inactive')) DEFAULT 'Active',
  added_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS rooms (
  id TEXT PRIMARY KEY,
  qr_code_id TEXT UNIQUE NOT NULL,
  block TEXT NOT NULL,
  floor TEXT NOT NULL,
  department TEXT NOT NULL,
  room_number TEXT NOT NULL,
  room_name TEXT NOT NULL,
  room_type TEXT NOT NULL,
  assets JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tickets (
  id TEXT PRIMARY KEY,
  ticket_code TEXT UNIQUE NOT NULL,
  room_id TEXT NOT NULL REFERENCES rooms(id),
  qr_code_id TEXT NOT NULL,
  block TEXT NOT NULL,
  floor TEXT NOT NULL,
  department TEXT NOT NULL,
  room_name TEXT NOT NULL,
  reporter_id TEXT NOT NULL REFERENCES users(id),
  reporter_name TEXT NOT NULL,
  note TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('IT', 'Electrical', 'Housekeeping', 'Plumbing', 'Furniture')),
  severity TEXT NOT NULL CHECK (severity IN ('Low', 'Medium', 'High', 'Critical')),
  status TEXT NOT NULL CHECK (status IN ('Reported', 'Assigned', 'Resolved')),
  assigned_team TEXT NOT NULL,
  assigned_staff_id TEXT REFERENCES users(id),
  assigned_staff_name TEXT,
  before_photo_url TEXT,
  after_photo_url TEXT,
  closure_note TEXT,
  ai_triage JSONB NOT NULL DEFAULT '{}'::jsonb,
  sla_hours INTEGER NOT NULL,
  sla_due_at TIMESTAMPTZ NOT NULL,
  escalated BOOLEAN NOT NULL DEFAULT FALSE,
  escalated_at TIMESTAMPTZ,
  upvotes INTEGER NOT NULL DEFAULT 1,
  upvoted_by JSONB NOT NULL DEFAULT '[]'::jsonb,
  duplicate_count INTEGER NOT NULL DEFAULT 0,
  duplicates JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  assigned_at TIMESTAMPTZ,
  resolved_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  ticket_id TEXT NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  actor_name TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  details TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  ticket_id TEXT REFERENCES tickets(id) ON DELETE SET NULL,
  department TEXT,
  channel TEXT NOT NULL CHECK (channel IN ('WhatsApp', 'Email')),
  recipient TEXT NOT NULL,
  event_type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Delivered',
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_roster_lookup ON roster(roll_no, email, department);
CREATE INDEX IF NOT EXISTS idx_tickets_department_status ON tickets(department, status);
CREATE INDEX IF NOT EXISTS idx_tickets_room_status ON tickets(room_id, status);
CREATE INDEX IF NOT EXISTS idx_tickets_sla_due ON tickets(sla_due_at) WHERE status <> 'Resolved';
