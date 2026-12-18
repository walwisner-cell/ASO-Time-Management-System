/**
 * ASO Staff Overtime Management System — SQLite Backend
 * Node.js + Express + sql.js (no compilation required)
 *
 * Serves the app at http://localhost:8420
 */

const express      = require('express');
const path         = require('path');
const fs           = require('fs');
const os           = require('os');
const crypto       = require('crypto');
const bcrypt       = require('bcryptjs');
const cookieParser = require('cookie-parser');
const helmet       = require('helmet');
const rateLimit    = require('express-rate-limit');

// ── Crash resilience ────────────────────────────────────────
// Without these, one uncaught error anywhere (a bad dependency call, a typo in
// a rarely-hit code path, a promise rejection nobody awaited) kills the whole
// process for every user until the host notices and restarts it. Instead:
// log clearly, save whatever's in memory to disk if possible, then exit —
// letting the platform's normal restart bring the app back up cleanly rather
// than continuing to run in a potentially corrupted state.
function crashSafeExit(kind, err) {
  console.error(`[ASO] ${kind}:`, err);
  try { if (typeof persistDB === 'function' && db) persistDB(); }
  catch (saveErr) { console.error('[ASO] Could not save DB during crash handling:', saveErr); }
  process.exit(1);
}
process.on('uncaughtException', (err) => crashSafeExit('Uncaught exception', err));
process.on('unhandledRejection', (err) => crashSafeExit('Unhandled promise rejection', err));

// ── Configuration ──────────────────────────────────────────
const PORT      = process.env.PORT || 8420;
const HOST      = process.env.HOST || (process.env.PORT ? '0.0.0.0' : '127.0.0.1');
const IS_PROD   = !!process.env.PORT; // Render (and most hosts) set PORT for us
// On Render, set DB_DIR to a mounted persistent disk path (e.g. /var/data)
// via an environment variable, otherwise falls back to local behavior.
const DB_DIR    = process.env.DB_DIR || path.join(os.homedir(), 'ASO_OT_Data');
const DB_PATH   = path.join(DB_DIR, 'aso_ot.db');
const BACKUP_DIR = path.join(DB_DIR, 'backups');
const BACKUP_RETENTION = 14; // keep the last 14 automatic backups
const HTML_FILE = path.join(__dirname, 'ASO_OT_SYSTEM_SQL.html');
const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours — absolute session lifetime
const SESSION_IDLE_TIMEOUT_MS = 60 * 60 * 1000; // 1 hour — session dies early if unused this long, even within the 24hr window
const SESSION_COOKIE = 'aso_session';

if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
if (!fs.existsSync(BACKUP_DIR)) fs.mkdirSync(BACKUP_DIR, { recursive: true });

// ── Load sql.js ────────────────────────────────────────────
const initSqlJs = require('sql.js');

let db; // will be set after async init

// ── Password hashing (bcrypt, with transparent migration from the old
//    client-side SHA-256+static-salt scheme used before this update) ──
const LEGACY_SALT = 'ASO_OT_SECURE_SALT_v7';
function legacySha256(pw) {
  return crypto.createHash('sha256').update(pw + LEGACY_SALT).digest('hex');
}
function isBcryptHash(s)   { return typeof s === 'string' && /^\$2[aby]\$\d{2}\$/.test(s); }
function isLegacySha256(s) { return typeof s === 'string' && /^[0-9a-f]{64}$/i.test(s); }
async function verifyPassword(storedHash, plaintext) {
  if (isBcryptHash(storedHash))   return bcrypt.compare(plaintext, storedHash);
  if (isLegacySha256(storedHash)) return legacySha256(plaintext) === storedHash;
  return plaintext === storedHash; // fresh/never-migrated plaintext seed value
}

// ── Default seed data ──────────────────────────────────────
// SECURITY FIX (was): USERS: [{ ..., password: 'admin123', ... }] — a real,
// working default credential sitting in the source code, applied
// automatically on first run. Since this repo is on GitHub, that meant
// anyone who saw the code (or guessed it) could log in as admin on any
// fresh deploy, and — because password comparison fell back to a plain
// string match for anything that wasn't already hashed — that fallback
// value would actually keep working until someone manually changed it.
// Now the seed pulls the first admin's credentials from environment
// variables (same pattern as the other ASO apps), hashed before storage,
// and skips creating an admin at all — rather than falling back to
// something guessable — if they're not set, matching how the seed already
// warns instead of creating a weak account when other required values are
// missing.
const SEED_ADMIN_USERNAME = process.env.SEED_ADMIN_USERNAME || 'admin';
const SEED_ADMIN_PASSWORD_HASH = process.env.SEED_ADMIN_PASSWORD
  ? bcrypt.hashSync(process.env.SEED_ADMIN_PASSWORD, 10)
  : null;
if (!SEED_ADMIN_PASSWORD_HASH) {
  console.warn('⚠️  SEED_ADMIN_PASSWORD is not set — no default admin account will be created on first run. Set it in your environment before the very first deploy of a fresh database.');
}

const DEFAULT_SEED = {
  PAY_CONFIG: { anchorDate: '2026-05-09', periodDays: 14, otThreshold: 80, otByLocation: true,
    defaultDeductions: [
      { id: 'ded_federal', label: 'Federal Withholding', type: 'percent', value: 0 },
      { id: 'ded_fica', label: 'FICA', type: 'percent', value: 7.65 },
      { id: 'ded_state', label: 'State Withholding', type: 'percent', value: 3.07 },
    ] },
  USERS: SEED_ADMIN_PASSWORD_HASH
    ? [{ id: 'U001', username: SEED_ADMIN_USERNAME, password: SEED_ADMIN_PASSWORD_HASH, name: 'Admin', role: 'admin' }]
    : [],
  LOCATIONS: [
    { id:'L01', name:'Serah House',     rate:18.5,  mult:1.5, notes:'Standard',                rateHistory:[{rate:18.5,  mult:1.5,effectiveFrom:'2000-01-01'}] },
    { id:'L02', name:'Benjamin House',  rate:13,    mult:1.5, notes:'Standard',                rateHistory:[{rate:13,    mult:1.5,effectiveFrom:'2000-01-01'}] },
    { id:'L03', name:'Atima House',     rate:11.75, mult:1.5, notes:'Standard',                rateHistory:[{rate:11.75, mult:1.5,effectiveFrom:'2000-01-01'}] },
    { id:'L04', name:'Gabriella House', rate:14,    mult:1.5, notes:'Standard',                rateHistory:[{rate:14,    mult:1.5,effectiveFrom:'2000-01-01'}] },
    { id:'L05', name:'Usene House',     rate:12,    mult:1.5, notes:'Standard',                rateHistory:[{rate:12,    mult:1.5,effectiveFrom:'2000-01-01'}] },
    { id:'L06', name:'William House',   rate:13.5,  mult:1.5, notes:'Standard',                rateHistory:[{rate:13.5, mult:1.5,effectiveFrom:'2000-01-01'}] },
    { id:'L07', name:'Office',          rate:15,    mult:1.5, notes:'Administrative / Office', rateHistory:[{rate:15,   mult:1.5,effectiveFrom:'2000-01-01'}] },
    { id:'L08', name:'Lead Staff',      rate:20,    mult:1.5, notes:'Lead Staff',              rateHistory:[{rate:20,   mult:1.5,effectiveFrom:'2000-01-01'}] },
    { id:'L09', name:'Daniel House',    rate:12.5,  mult:1.5, notes:'Standard',                rateHistory:[{rate:12.5, mult:1.5,effectiveFrom:'2000-01-01'}] },
  ],
  STAFF: [
    {id:'S001',first:'Alfred',    last:'Erzondah', title:'DSP',     type:'Full-Time',loc:'Usene House',     rate:12,    start:'2024-06-18',status:'Active'},
    {id:'S002',first:'Ashley',    last:'Parker',   title:'DSP',     type:'Full-Time',loc:'Atima House',     rate:11.75, start:'2026-01-25',status:'Active'},
    {id:'S003',first:'Daniel',    last:'Juan',     title:'DSP',     type:'Full-Time',loc:'Gabriella House', rate:14,    start:'2025-07-20',status:'Active'},
    {id:'S004',first:'Ekram',     last:'Boukhiar', title:'DSP',     type:'Full-Time',loc:'Gabriella House', rate:14,    start:'2025-07-09',status:'Active'},
    {id:'S005',first:'Ezekiel',   last:'Wilson',   title:'DSP',     type:'Full-Time',loc:'Gabriella House', rate:14,    start:'2024-12-31',status:'Active'},
    {id:'S006',first:'Gyude',     last:'Morgan',   title:'DSP',     type:'Full-Time',loc:'William House',   rate:13.5,  start:'2024-06-14',status:'Active'},
    {id:'S007',first:'Kathleen',  last:'Sims',     title:'DSP',     type:'Full-Time',loc:'Lead Staff',      rate:20,    start:'2025-10-26',status:'Active'},
    {id:'S008',first:'Marvin',    last:'Davis',    title:'DSP',     type:'Full-Time',loc:'Gabriella House', rate:14,    start:'2026-01-26',status:'Active'},
    {id:'S009',first:'Melvin',    last:'Morris',   title:'DSP',     type:'Full-Time',loc:'Usene House',     rate:12,    start:'2025-03-28',status:'Active'},
    {id:'S010',first:'Prince',    last:'Dolo',     title:'DSP',     type:'Full-Time',loc:'William House',   rate:13.5,  start:'2025-04-05',status:'Inactive'},
    {id:'S011',first:'Samuel',    last:'Baz',      title:'DSP',     type:'Full-Time',loc:'Usene House',     rate:12,    start:'2024-11-25',status:'Active'},
    {id:'S012',first:'Sawala',    last:'Koiyan',   title:'DSP',     type:'Full-Time',loc:'Atima House',     rate:11.75, start:'2025-09-14',status:'Active'},
    {id:'S013',first:'Sharon',    last:'Potoway',  title:'DSP',     type:'Full-Time',loc:'William House',   rate:13.5,  start:'2025-05-15',status:'Active'},
    {id:'S014',first:'Wadiyah',   last:'Campbell', title:'DSP',     type:'Full-Time',loc:'Lead Staff',      rate:20,    start:'2025-07-01',status:'Active'},
    {id:'S015',first:'Tracey',    last:'Chambers', title:'DSP',     type:'Full-Time',loc:'Benjamin House',  rate:13,    start:'2025-09-01',status:'Active'},
    {id:'S016',first:'David',     last:'Wuokolo',  title:'DSP',     type:'Full-Time',loc:'Usene House',     rate:12,    start:'2024-09-22',status:'Active'},
    {id:'S017',first:'Ribekia',   last:'Jenkins',  title:'Manager', type:'Full-Time',loc:'Office',          rate:15,    start:'2025-10-18',status:'Active'},
    {id:'S018',first:'Yemah',     last:'Price',    title:'DSP',     type:'Full-Time',loc:'Atima House',     rate:11.75, start:'2026-01-24',status:'Active'},
    {id:'S019',first:'Tohn',      last:'Zuo',      title:'DSP',     type:'Full-Time',loc:'Atima House',     rate:11.75, start:'2025-10-03',status:'Active'},
    {id:'S020',first:'Simeon',    last:'Barwu',    title:'DSP',     type:'Full-Time',loc:'Atima House',     rate:11.75, start:'2025-03-10',status:'Active'},
    {id:'S021',first:'Sellorm',   last:'Foley',    title:'DSP',     type:'Full-Time',loc:'Atima House',     rate:11.75, start:'2026-02-01',status:'Active'},
    {id:'S022',first:'Romeo',     last:'Kollie',   title:'DSP',     type:'Full-Time',loc:'Atima House',     rate:11.75, start:'2026-01-27',status:'Active'},
    {id:'S023',first:'Hussanatu', last:'Kamara',   title:'DSP',     type:'Full-Time',loc:'Benjamin House',  rate:13,    start:'2026-01-28',status:'Active'},
    {id:'S024',first:'Gilbert',   last:'Harris',   title:'DSP',     type:'Full-Time',loc:'Atima House',     rate:11.75, start:'2026-01-28',status:'Active'},
    {id:'S025',first:'Vamuyah',   last:'Sherif',   title:'DSP',     type:'Full-Time',loc:'Gabriella House', rate:14,    start:'2025-03-06',status:'Active'},
  ],
  SHIFTS: [], PENDING_APPROVALS: [], APPROVED_EXCEPTIONS: [],
  DATE_CORRECTION_LOG: [], DELETION_LOG: [], AUDIT_LOG: [], PAYROLL_RECORDS: []
};

// ── DB helpers ─────────────────────────────────────────────
function run(sql, params = []) {
  db.run(sql, params);
  return { changes: db.getRowsModified() };
}

function all(sql, params = []) {
  const stmt = db.prepare(sql);
  const rows = [];
  stmt.bind(params);
  while (stmt.step()) rows.push(stmt.getAsObject());
  stmt.free();
  return rows;
}

function get(sql, params = []) {
  const rows = all(sql, params);
  return rows[0] || null;
}

function persistDB() {
  const data = db.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));
}

// ── Audit log hash chain (tamper-evidence) ──────────────────
// Each entry's hash is computed from the previous entry's hash plus this
// entry's own content — the same principle a blockchain uses. Changing or
// deleting ANY past entry changes what its hash *should* be, which no longer
// matches what every later entry was chained from — breaking the chain from
// that point forward. This is deterministic and stateless: given the same
// entries in the same order, /api/audit-log/verify can recompute the exact
// same chain from scratch and prove nothing was altered, rather than just
// making tampering harder through the normal app (which append-only merging
// already handled, but couldn't detect direct database tampering).
const AUDIT_CHAIN_GENESIS = 'GENESIS';
function computeEntryHash(prevHash, entry) {
  const payload = `${prevHash}|${entry.id}|${entry.type}|${entry.detail}|${entry.by}|${entry.byRole}|${entry.at}|${entry.ts}`;
  return crypto.createHash('sha256').update(payload).digest('hex');
}
function computeHashChain(entriesOldestFirst) {
  let prevHash = AUDIT_CHAIN_GENESIS;
  return entriesOldestFirst.map(e => {
    const hash = computeEntryHash(prevHash, e);
    prevHash = hash;
    return { ...e, hash };
  });
}

// Writes directly to the audit_log table — used for actions that happen through
// dedicated endpoints (like leave requests) rather than the generic bulk-save
// path, so they're never silently missing from the tamper-resistant audit trail.
// Matches the exact shape the client's own auditLog() function produces
// (type/detail/meta/by/byRole/at/ts) so entries render identically either way.
function writeAuditLog(type, detail, user, meta) {
  const id = 'AL' + Date.now() + Math.random().toString(36).slice(2,8);
  const ts = Date.now();
  const at = new Date().toLocaleString();
  const by = (user && user.name) || 'System';
  const byRole = (user && user.role) || 'system';
  const newEntry = { id, type, detail: detail || '', by, byRole, at, ts };

  // Recompute the chain including this new entry, so its hash is guaranteed
  // consistent with however saveDB() would compute it for the same data.
  const existing = all('SELECT id,type,detail,by,by_role AS byRole,at,ts FROM audit_log ORDER BY ts ASC');
  const chained = computeHashChain([...existing, newEntry]);
  const hash = chained[chained.length - 1].hash;

  run(`INSERT INTO audit_log (id,type,detail,meta,by,by_role,at,ts,hash,action,user_id,created_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
      [id, type, detail || '', meta ? JSON.stringify(meta) : '', by, byRole, at, ts, hash,
       type, (user && user.id) || '', new Date(ts).toISOString()]);
}

// ── Granular permissions ────────────────────────────────────
// Every permission key that exists in the system, organized by module. This
// is the single source of truth for what CAN be granted — a custom role's
// stored permissions are validated against this list on every save, so a
// tampered or malformed role definition can never grant something that
// isn't a real, recognized permission.
const ALL_PERMISSIONS = [
  'dashboard_view',
  'shifts_view', 'shifts_add', 'shifts_edit', 'shifts_delete', 'shifts_date_correction',
  'approvals_view', 'approvals_review_shifts', 'approvals_review_leave', 'approvals_review_clock', 'clock_override',
  'clock_locations_view',
  'payroll_view', 'payroll_run', 'payroll_unlock', 'taxes_manage',
  'staff_view', 'staff_manage', 'staff_view_wage', 'staff_pto_adjust',
  'locations_view', 'locations_manage',
  'users_view', 'users_manage', 'roles_manage',
  'data_export', 'data_backup',
  'reports_view', 'audit_view', 'audit_verify',
  // RESTRICTING permission (not a power): turns a custom role into a
  // "timesheet entry only" role. The holder sees and can enter/edit time only
  // for the houses / staff an admin assigns to their account, and nothing else.
  'timesheet_scoped',
];
// Importing a whole new database or factory-resetting are deliberately NOT
// in ALL_PERMISSIONS at all — both endpoints stay hard-coded to requireAdmin
// (true admin only, no custom role can ever be granted around it) as a
// safety backstop for the two most destructive actions in the system.
// Keeping them out of the assignable list entirely, rather than defining
// them here and simply never checking them, means an admin creating a
// custom role can never be shown a checkbox that looks like it grants
// something it actually doesn't.

// The four original roles are "built-in": their permissions are fixed here
// in code, not in the database, specifically so nothing (a bug, a bad
// migration, direct database access) can ever silently weaken what "admin"
// or "supervisor" is allowed to do. This mapping preserves the EXACT same
// behavior these roles already had before granular permissions existed —
// no existing account's access changes because this system was added.
const BUILTIN_ROLE_PERMISSIONS = {
  admin: ALL_PERMISSIONS.filter(p => p !== 'timesheet_scoped'), // everything, always (the scoped-entry restriction never applies to admin)
  supervisor: [
    'dashboard_view', 'shifts_view', 'shifts_add', 'shifts_edit',
    'approvals_view', 'approvals_review_shifts', 'approvals_review_leave', 'approvals_review_clock', 'clock_override',
    'payroll_view', 'staff_view', 'locations_view', 'reports_view',
  ],
  viewer: [
    'dashboard_view', 'shifts_view', 'approvals_view', 'payroll_view',
    'staff_view', 'locations_view', 'reports_view', 'audit_view',
  ],
  employee: [], // employees use their own scoped self-service endpoints, not this permission system at all
};

// A "timesheet entry only" role can't be mixed with other powers (the only
// extra allowed is deleting shifts inside its own scope) — otherwise it would
// quietly stop being "only".
function normalizeRolePerms(perms) {
  if (!perms.includes('timesheet_scoped')) return perms;
  return perms.includes('shifts_delete') ? ['timesheet_scoped', 'shifts_delete'] : ['timesheet_scoped'];
}

function roleExists(roleName) {
  if (BUILTIN_ROLE_PERMISSIONS[roleName]) return true;
  return !!get('SELECT id FROM roles WHERE name = ?', [roleName]);
}

function getRolePermissions(roleName) {
  if (BUILTIN_ROLE_PERMISSIONS[roleName]) return BUILTIN_ROLE_PERMISSIONS[roleName];
  const row = get('SELECT permissions FROM roles WHERE name = ?', [roleName]);
  if (!row) return [];
  try {
    const perms = JSON.parse(row.permissions);
    // Re-validate against ALL_PERMISSIONS on every read too, not just on
    // save — defense in depth in case a permission was ever removed from
    // the taxonomy after a role was created with it.
    return Array.isArray(perms) ? perms.filter(p => ALL_PERMISSIONS.includes(p)) : [];
  } catch (e) { return []; }
}

// The one function every permission check in this file should call. Takes
// the full req.user object (needs .role) and a permission key.
function hasPermission(user, permissionKey) {
  if (!user || !user.role) return false;
  if (!ALL_PERMISSIONS.includes(permissionKey)) return false; // fail closed on an unrecognized key, never fail open
  return getRolePermissions(user.role).includes(permissionKey);
}


// ── Backups ────────────────────────────────────────────────
// Snapshots the current DB file into BACKUP_DIR with a timestamped name, then
// prunes older automatic backups beyond BACKUP_RETENTION. Manual backups
// (triggered by an admin) are marked in the filename and are never pruned
// automatically — only automatic ones are rotated.
function createBackup(kind) {
  persistDB(); // make sure the on-disk file reflects the latest in-memory state first
  const ts = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `aso_ot_${kind || 'auto'}_${ts}.db`;
  const dest = path.join(BACKUP_DIR, filename);
  fs.copyFileSync(DB_PATH, dest);
  if (!kind || kind === 'auto') pruneOldBackups();
  return filename;
}

function pruneOldBackups() {
  const files = fs.readdirSync(BACKUP_DIR)
    .filter(f => f.startsWith('aso_ot_auto_') && f.endsWith('.db'))
    .map(f => ({ name: f, time: fs.statSync(path.join(BACKUP_DIR, f)).mtimeMs }))
    .sort((a, b) => b.time - a.time);
  files.slice(BACKUP_RETENTION).forEach(f => {
    try { fs.unlinkSync(path.join(BACKUP_DIR, f.name)); } catch (e) { /* ignore */ }
  });
}

function listBackups() {
  return fs.readdirSync(BACKUP_DIR)
    .filter(f => f.endsWith('.db'))
    .map(f => {
      const stat = fs.statSync(path.join(BACKUP_DIR, f));
      return { name: f, sizeKB: Math.round(stat.size / 1024), createdAt: stat.mtime.toISOString(),
               manual: f.startsWith('aso_ot_manual_') };
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

// ── Schema ─────────────────────────────────────────────────
function createSchema() {
  db.run(`CREATE TABLE IF NOT EXISTS pay_config (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    anchor_date TEXT NOT NULL,
    period_days INTEGER NOT NULL DEFAULT 14,
    ot_threshold INTEGER NOT NULL DEFAULT 80,
    default_deductions TEXT DEFAULT '[]',
    meal_break_threshold_hours REAL DEFAULT 5
  )`);
  // Safe migration for databases created before default_deductions existed
  try { db.run(`ALTER TABLE pay_config ADD COLUMN default_deductions TEXT DEFAULT '[]'`); } catch (e) { /* already exists */ }
  // 5 hours matches California's meal-break trigger, a reasonable default —
  // adjustable per organization since exact thresholds vary by jurisdiction.
  try { db.run(`ALTER TABLE pay_config ADD COLUMN meal_break_threshold_hours REAL DEFAULT 5`); } catch (e) { /* already exists */ }
  // 1 = overtime counted at each house separately (the owner's rule: overtime
  // only after the threshold at one house); 0 = all houses combined.
  try { db.run(`ALTER TABLE pay_config ADD COLUMN ot_by_location INTEGER DEFAULT 1`); } catch (e) { /* already exists */ }
  // v144: settings with no column of their own — the Office break minutes (lost on
  // every reload before v144), the holidays shown on timesheets, and ASO's own days.
  try { db.run(`ALTER TABLE pay_config ADD COLUMN extra_data TEXT DEFAULT '{}'`); } catch (e) { /* already exists */ }
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL, name TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'viewer',
    staff_id TEXT DEFAULT NULL
  )`);
  try { db.run(`ALTER TABLE users ADD COLUMN staff_id TEXT DEFAULT NULL`); } catch (e) { /* already exists */ }
  // JSON {locations:[names], staff:[ids]} — which houses / staff a "timesheet entry only" user may enter time for.
  try { db.run(`ALTER TABLE users ADD COLUMN entry_scope TEXT DEFAULT NULL`); } catch (e) { /* already exists */ }
  // Custom roles: 'admin'/'supervisor'/'viewer'/'employee' are built-in and
  // never stored here — their permissions are fixed in code (see
  // BUILTIN_ROLE_PERMISSIONS below) specifically so they can never be
  // accidentally weakened by editing a database row. Anything else is a
  // custom role, defined here with a per-permission-key JSON object.
  db.run(`CREATE TABLE IF NOT EXISTS roles (
    id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE,
    permissions TEXT NOT NULL DEFAULT '{}',
    created_by TEXT DEFAULT '', created_at TEXT NOT NULL
  )`);
  db.run(`CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires_at INTEGER NOT NULL,
    last_activity INTEGER DEFAULT 0
  )`);
  try { db.run(`ALTER TABLE sessions ADD COLUMN last_activity INTEGER DEFAULT 0`); } catch (e) { /* already exists */ }
  db.run(`CREATE TABLE IF NOT EXISTS locations (
    id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE,
    rate REAL NOT NULL DEFAULT 0, mult REAL NOT NULL DEFAULT 1.5,
    notes TEXT DEFAULT '', rate_history TEXT DEFAULT '[]',
    max_staff INTEGER DEFAULT 0
  )`);
  // 0 = no limit. Migration is additive so existing installs don't suddenly
  // start blocking anyone — every location defaults to unlimited until an
  // admin explicitly sets a cap.
  try { db.run(`ALTER TABLE locations ADD COLUMN max_staff INTEGER DEFAULT 0`); } catch (e) { /* already exists */ }
  // v133 — staff per shift [1st, 2nd, 3rd] for the Management Report's staffing
  // allocation, as JSON ('' = the house's standard pattern).
  try { db.run(`ALTER TABLE locations ADD COLUMN shift_staff TEXT DEFAULT ''`); } catch (e) { /* already exists */ }
  // v139: dated changes to staff per shift, so a change applies from its date on and earlier reports keep the old pattern.
  try { db.run(`ALTER TABLE locations ADD COLUMN shift_staff_history TEXT DEFAULT ''`); } catch (e) { /* already exists */ }
  db.run(`CREATE TABLE IF NOT EXISTS staff (
    id TEXT PRIMARY KEY, first TEXT NOT NULL, last TEXT NOT NULL,
    title TEXT DEFAULT 'DSP', type TEXT DEFAULT 'Full-Time',
    loc TEXT DEFAULT '', rate REAL NOT NULL DEFAULT 0,
    start TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'Active',
    pto_balance REAL DEFAULT 0
  )`);
  try { db.run(`ALTER TABLE staff ADD COLUMN pto_balance REAL DEFAULT 0`); } catch (e) { /* already exists */ }
  // pay_type: 'hourly' (default, existing shift/OT-based calculation),
  // 'salary' (a fixed amount every pay period, no shift entry needed),
  // 'external' (hours tracked in a different system entirely — e.g. a
  // separate biweekly payroll program for another group under the same
  // company — entered manually per period so it still lands in the same
  // final payroll run as everyone else).
  // v127 — extra_data keeps the staff fields that have no column of their own:
  // the W-4 details and the dated history of home location and pay rate
  // (STAFF_EXTRA_KEYS). Before v127 these were dropped on every save.
  ['pay_type TEXT DEFAULT \'hourly\'', 'salary_amount REAL DEFAULT 0', 'extra_data TEXT DEFAULT \'{}\''].forEach(colDef => {
    try { db.run(`ALTER TABLE staff ADD COLUMN ${colDef}`); } catch (e) { /* already exists */ }
  });
  // One row per external-payroll staff member per pay period — the actual
  // number entered by an admin from whatever the other program reports,
  // since there's no shift data in this system to compute it from.
  db.run(`CREATE TABLE IF NOT EXISTS external_payroll_entries (
    id TEXT PRIMARY KEY, staff_id TEXT NOT NULL, period_start TEXT NOT NULL,
    hours REAL DEFAULT 0, amount REAL NOT NULL DEFAULT 0, notes TEXT DEFAULT '',
    entered_by TEXT DEFAULT '', entered_at TEXT NOT NULL,
    UNIQUE(staff_id, period_start)
  )`);
  db.run(`CREATE TABLE IF NOT EXISTS shifts (
    id TEXT PRIMARY KEY, staff_id TEXT NOT NULL, date TEXT NOT NULL,
    time_in TEXT NOT NULL, time_out TEXT NOT NULL, loc TEXT DEFAULT '',
    hours REAL DEFAULT 0, reg_hours REAL DEFAULT 0, ot_hours REAL DEFAULT 0,
    approved INTEGER DEFAULT 0, period_start TEXT DEFAULT '',
    period_end TEXT DEFAULT '', extra_data TEXT DEFAULT '{}',
    source TEXT DEFAULT 'manual'
  )`);
  // 'manual' (entered by an admin/supervisor), 'clock_in' (employee clocked
  // themselves in/out, then approved), or 'clock_in_override' (an admin
  // clocked someone in past capacity, or closed out a stuck clock-in on
  // their behalf, before it was approved). Existing shifts predate this
  // column and default to 'manual', which is accurate — they were all
  // entered by hand before clock in/out existed.
  try { db.run(`ALTER TABLE shifts ADD COLUMN source TEXT DEFAULT 'manual'`); } catch (e) { /* already exists */ }
  // A rejected shift is never deleted — it stays fully visible to the
  // employee (with the reason) and excluded from payroll, rather than
  // silently vanishing with no explanation. Deleting a shift is still
  // available separately for genuine mistakes (duplicate entry, wrong
  // person entirely); rejecting is for "this happened, but shouldn't count."
  ['shift_status TEXT DEFAULT \'active\'', 'rejected_reason TEXT DEFAULT \'\'', 'rejected_by TEXT DEFAULT \'\'', 'rejected_at TEXT DEFAULT \'\''].forEach(colDef => {
    try { db.run(`ALTER TABLE shifts ADD COLUMN ${colDef}`); } catch (e) { /* already exists */ }
  });
  db.run(`CREATE TABLE IF NOT EXISTS pending_approvals (id TEXT PRIMARY KEY, data TEXT NOT NULL)`);
  db.run(`CREATE TABLE IF NOT EXISTS approved_exceptions (id TEXT PRIMARY KEY, data TEXT NOT NULL)`);
  db.run(`CREATE TABLE IF NOT EXISTS date_correction_log (id TEXT PRIMARY KEY, data TEXT NOT NULL)`);
  db.run(`CREATE TABLE IF NOT EXISTS deletion_log (id TEXT PRIMARY KEY, data TEXT NOT NULL)`);
  db.run(`CREATE TABLE IF NOT EXISTS payroll_records (id TEXT PRIMARY KEY, data TEXT NOT NULL)`);
  db.run(`CREATE TABLE IF NOT EXISTS leave_requests (
    id TEXT PRIMARY KEY, staff_id TEXT NOT NULL, type TEXT NOT NULL,
    start_date TEXT NOT NULL, end_date TEXT NOT NULL, hours REAL NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'pending', notes TEXT DEFAULT '',
    requested_by TEXT DEFAULT '', requested_at TEXT NOT NULL,
    reviewed_by TEXT DEFAULT '', reviewed_at TEXT DEFAULT ''
  )`);
  // Clock in/out: an employee clocks in and out themselves, but nothing
  // touches the real SHIFTS table (and therefore payroll/OT calculations)
  // until an admin or supervisor reviews and approves it. Dates/times are
  // the employee's own local date/time strings, reported by their browser
  // at the moment they click — exactly like every other date/time in this
  // app already works (manual shift entry trusts the browser's local date
  // too). Deliberately NOT server-side epoch-to-local-time conversion,
  // which would silently reintroduce the same timezone bug fixed earlier
  // this session (the server doesn't know what timezone the employee is
  // actually in). status begins 'open' while clocked in, becomes 'pending'
  // once clocked out (ready for review), then 'approved' or 'denied'.
  db.run(`CREATE TABLE IF NOT EXISTS clock_entries (
    id TEXT PRIMARY KEY, staff_id TEXT NOT NULL, location TEXT DEFAULT '',
    clock_in_date TEXT NOT NULL, clock_in_time TEXT NOT NULL,
    clock_out_date TEXT DEFAULT '', clock_out_time TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'open', notes TEXT DEFAULT '',
    reviewed_by TEXT DEFAULT '', reviewed_at TEXT DEFAULT '',
    shift_id TEXT DEFAULT '', created_at TEXT NOT NULL,
    overridden INTEGER DEFAULT 0, override_reason TEXT DEFAULT '', override_by TEXT DEFAULT ''
  )`);
  [
    'overridden INTEGER DEFAULT 0', 'override_reason TEXT DEFAULT \'\'', 'override_by TEXT DEFAULT \'\'',
    // Geolocation is best-effort and point-in-time only — captured once at
    // the moment of the clock action, never continuously tracked. Always
    // NULL if the employee's browser didn't grant location permission or
    // the request failed/timed out; clocking in/out never blocks on this.
    'clock_in_lat REAL DEFAULT NULL', 'clock_in_lng REAL DEFAULT NULL', 'clock_in_accuracy REAL DEFAULT NULL',
    'clock_out_lat REAL DEFAULT NULL', 'clock_out_lng REAL DEFAULT NULL', 'clock_out_accuracy REAL DEFAULT NULL'
  ].forEach(colDef => {
    try { db.run(`ALTER TABLE clock_entries ADD COLUMN ${colDef}`); } catch (e) { /* already exists */ }
  });
  // When a staff member is marked Inactive but still has shift hours on
  // record for a pay period (they worked before being deactivated, or came
  // back for a one-off shift), payroll should never silently either include
  // or drop those hours. One row per staff+period combo once flagged;
  // 'pending' is treated exactly like 'denied' by payroll — excluded and
  // clearly called out as excluded — until an admin explicitly approves it.
  db.run(`CREATE TABLE IF NOT EXISTS payroll_inactive_flags (
    id TEXT PRIMARY KEY, staff_id TEXT NOT NULL, period_start TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending', notes TEXT DEFAULT '',
    reviewed_by TEXT DEFAULT '', reviewed_at TEXT DEFAULT '', created_at TEXT NOT NULL,
    UNIQUE(staff_id, period_start)
  )`);
  // Meal breaks are unpaid and get subtracted from the shift's paid hours
  // when the clock entry is approved; rest breaks are logged but remain
  // paid (the norm in most jurisdictions — a short rest break isn't an
  // unpaid deduction the way a meal break is). One row per break taken
  // during a single clock-in; a shift can have more than one.
  db.run(`CREATE TABLE IF NOT EXISTS clock_breaks (
    id TEXT PRIMARY KEY, clock_entry_id TEXT NOT NULL, break_type TEXT NOT NULL DEFAULT 'meal',
    start_date TEXT NOT NULL, start_time TEXT NOT NULL,
    end_date TEXT DEFAULT '', end_time TEXT DEFAULT '',
    created_at TEXT NOT NULL
  )`);
  db.run(`CREATE TABLE IF NOT EXISTS audit_log (
    id TEXT PRIMARY KEY, action TEXT NOT NULL, detail TEXT DEFAULT '',
    user_id TEXT DEFAULT '', created_at TEXT NOT NULL,
    type TEXT DEFAULT '', meta TEXT DEFAULT '', by TEXT DEFAULT '',
    by_role TEXT DEFAULT '', at TEXT DEFAULT '', ts INTEGER DEFAULT 0,
    hash TEXT DEFAULT ''
  )`);
  // Migration: the audit log was originally built around action/user_id/created_at
  // columns, but the client (and the Audit Trail page that renders it) has always
  // used a different shape — type/by/byRole/at/ts. That mismatch meant every
  // audit entry came back malformed after a page reload. These columns fix it.
  ['type','meta','by','by_role','at'].forEach(col => {
    try { db.run(`ALTER TABLE audit_log ADD COLUMN ${col} TEXT DEFAULT ''`); } catch (e) { /* already exists */ }
  });
  try { db.run(`ALTER TABLE audit_log ADD COLUMN hash TEXT DEFAULT ''`); } catch (e) { /* already exists */ }
  // Backfill: anyone upgrading from before this feature existed has audit
  // entries with no hash at all. Without this, /api/audit-log/verify would
  // report every pre-existing entry as "tampered" — a false alarm, not a
  // real detection — the moment they first check it. Recompute the whole
  // chain from scratch once so historical entries get a real, valid hash.
  try {
    const needsBackfill = get(`SELECT COUNT(*) as c FROM audit_log WHERE hash = '' OR hash IS NULL`);
    if (needsBackfill && needsBackfill.c > 0) {
      const rows = all('SELECT id,type,detail,by,by_role AS byRole,at,ts FROM audit_log ORDER BY ts ASC');
      const chained = computeHashChain(rows);
      for (const r of chained) run('UPDATE audit_log SET hash = ? WHERE id = ?', [r.hash, r.id]);
      console.log(`[ASO DB] Backfilled hash chain for ${chained.length} pre-existing audit log entries`);
    }
  } catch (e) { console.warn('[ASO DB] Audit hash backfill skipped:', e.message); }
  try { db.run(`ALTER TABLE audit_log ADD COLUMN ts INTEGER DEFAULT 0`); } catch (e) { /* already exists */ }
}

function loadDB() {
  const pcRow = get('SELECT * FROM pay_config WHERE id=1');
  const PAY_CONFIG = pcRow
    ? { anchorDate: pcRow.anchor_date, periodDays: pcRow.period_days, otThreshold: pcRow.ot_threshold,
        defaultDeductions: JSON.parse(pcRow.default_deductions || '[]'),
        mealBreakThresholdHours: pcRow.meal_break_threshold_hours || 5,
        otByLocation: pcRow.ot_by_location !== 0, ...payConfigExtraFrom(pcRow.extra_data) }
    : DEFAULT_SEED.PAY_CONFIG;

  // Password hashes never leave the server — the client has no legitimate use for them.
  const USERS     = all('SELECT id,username,name,role,staff_id,entry_scope FROM users').map(r => ({
    id: r.id, username: r.username, name: r.name, role: r.role, staffId: r.staff_id || null,
    entryScope: parseEntryScope(r.entry_scope)
  }));
  const LOCATIONS = all('SELECT * FROM locations').map(r => ({
    id: r.id, name: r.name, rate: r.rate, mult: r.mult, notes: r.notes,
    rateHistory: JSON.parse(r.rate_history || '[]'), maxStaff: r.max_staff || 0,
    shiftStaff: parseShiftStaff(r.shift_staff),
    shiftStaffHistory: parseShiftStaffHistory(r.shift_staff_history)
  }));
  const STAFF = all('SELECT * FROM staff').map(r => ({
    id: r.id, first: r.first, last: r.last, title: r.title,
    type: r.type, loc: r.loc, rate: r.rate, start: r.start, status: r.status,
    ptoBalance: r.pto_balance || 0, payType: r.pay_type || 'hourly', salaryAmount: r.salary_amount || 0,
    ...staffExtraFrom(r.extra_data)
  }));
  const EXTERNAL_PAYROLL_ENTRIES = all('SELECT * FROM external_payroll_entries').map(r => ({
    id: r.id, staffId: r.staff_id, periodStart: r.period_start, hours: r.hours || 0,
    amount: r.amount, notes: r.notes, enteredBy: r.entered_by, enteredAt: r.entered_at
  }));
  const SHIFTS = all('SELECT * FROM shifts').map(r => {
    const extra = JSON.parse(r.extra_data || '{}');
    return { id: r.id, staff: r.staff_id, date: r.date, start: r.time_in, end: r.time_out,
             location: r.loc, hours: r.hours, regHours: r.reg_hours, otHours: r.ot_hours,
             approved: !!r.approved, periodStart: r.period_start, periodEnd: r.period_end,
             source: r.source || 'manual', shiftStatus: r.shift_status || 'active',
             rejectedReason: r.rejected_reason || '', rejectedBy: r.rejected_by || '', rejectedAt: r.rejected_at || '',
             ...extra };
  });
  const PENDING_APPROVALS  = all('SELECT data FROM pending_approvals').map(r => JSON.parse(r.data));
  const APPROVED_EXCEPTIONS = all('SELECT data FROM approved_exceptions').map(r => JSON.parse(r.data));
  const DATE_CORRECTION_LOG = all('SELECT data FROM date_correction_log').map(r => JSON.parse(r.data));
  const DELETION_LOG        = all('SELECT data FROM deletion_log').map(r => JSON.parse(r.data));
  const PAYROLL_RECORDS     = all('SELECT data FROM payroll_records').map(r => JSON.parse(r.data));
  const AUDIT_LOG = all('SELECT id,type,detail,meta,by,by_role,at,ts FROM audit_log ORDER BY ts DESC')
    .map(r => ({ id: r.id, type: r.type, detail: r.detail, meta: r.meta ? JSON.parse(r.meta) : null,
                 by: r.by, byRole: r.by_role, at: r.at, ts: r.ts }));
  const LEAVE_REQUESTS = all('SELECT * FROM leave_requests').map(r => ({
    id: r.id, staffId: r.staff_id, type: r.type, startDate: r.start_date, endDate: r.end_date,
    hours: r.hours, status: r.status, notes: r.notes, requestedBy: r.requested_by,
    requestedAt: r.requested_at, reviewedBy: r.reviewed_by, reviewedAt: r.reviewed_at
  }));
  // Like LEAVE_REQUESTS, CLOCK_ENTRIES is read here for the client's benefit
  // but is NEVER written through the generic bulk save below — only through
  // the dedicated clock-in/out/review endpoints, so it can't be tampered
  // with via a raw save payload.
  const CLOCK_ENTRIES = all('SELECT * FROM clock_entries ORDER BY created_at DESC').map(r => ({
    id: r.id, staffId: r.staff_id, location: r.location,
    clockInDate: r.clock_in_date, clockInTime: r.clock_in_time,
    clockOutDate: r.clock_out_date || null, clockOutTime: r.clock_out_time || null,
    status: r.status, notes: r.notes, reviewedBy: r.reviewed_by, reviewedAt: r.reviewed_at,
    shiftId: r.shift_id || null,
    overridden: !!r.overridden, overrideReason: r.override_reason || '', overrideBy: r.override_by || ''
  }));
  const CLOCK_BREAKS = all('SELECT * FROM clock_breaks ORDER BY created_at DESC').map(r => ({
    id: r.id, clockEntryId: r.clock_entry_id, breakType: r.break_type,
    startDate: r.start_date, startTime: r.start_time,
    endDate: r.end_date || null, endTime: r.end_time || null
  }));

  return { PAY_CONFIG, USERS, LOCATIONS, STAFF, SHIFTS,
           PENDING_APPROVALS, APPROVED_EXCEPTIONS,
           DATE_CORRECTION_LOG, DELETION_LOG, AUDIT_LOG, PAYROLL_RECORDS, LEAVE_REQUESTS, CLOCK_ENTRIES,
           EXTERNAL_PAYROLL_ENTRIES, CLOCK_BREAKS };
}

function saveDB(data) {
  const { PAY_CONFIG, USERS, LOCATIONS, STAFF, SHIFTS,
          PENDING_APPROVALS, APPROVED_EXCEPTIONS,
          DATE_CORRECTION_LOG, DELETION_LOG, AUDIT_LOG, PAYROLL_RECORDS, LEAVE_REQUESTS } = data;

  // PAY_CONFIG
  run(`INSERT INTO pay_config (id,anchor_date,period_days,ot_threshold,default_deductions,meal_break_threshold_hours,ot_by_location,extra_data) VALUES (1,?,?,?,?,?,?,?)
       ON CONFLICT(id) DO UPDATE SET anchor_date=excluded.anchor_date,
       period_days=excluded.period_days, ot_threshold=excluded.ot_threshold,
       default_deductions=excluded.default_deductions, meal_break_threshold_hours=excluded.meal_break_threshold_hours,
       ot_by_location=excluded.ot_by_location, extra_data=excluded.extra_data`,
    [PAY_CONFIG.anchorDate, PAY_CONFIG.periodDays, PAY_CONFIG.otThreshold,
     JSON.stringify(PAY_CONFIG.defaultDeductions || []), PAY_CONFIG.mealBreakThresholdHours || 5,
     PAY_CONFIG.otByLocation === false ? 0 : 1, payConfigExtraTo(PAY_CONFIG)]);

  // USERS — passwords are managed exclusively through /api/auth/login (self-migration)
  // and /api/users/:id/password. Bulk saves NEVER overwrite an existing user's password
  // hash, no matter what the client sends — this is what keeps password changes safe
  // even though the whole app state round-trips through this one endpoint on every save.
  const existingPasswords = {};
  const existingEntryScopes = {};
  all('SELECT id, password, entry_scope FROM users').forEach(r => { existingPasswords[r.id] = r.password; existingEntryScopes[r.id] = r.entry_scope; });
  run('DELETE FROM users');
  for (const u of (USERS || [])) {
    let pw = existingPasswords[u.id];
    if (pw === undefined) {
      // Genuinely new user row — hash whatever was supplied (falls back to a random
      // password if none was given, so a malformed row can never create a blank-password account)
      // A value that is ALREADY a bcrypt hash (the seed admin, hashed once from
      // SEED_ADMIN_PASSWORD at startup) is stored as-is. Hashing it a second time
      // made the seeded admin impossible to log in with on a brand-new database.
      pw = isBcryptHash(u.password) ? u.password
         : u.password ? bcrypt.hashSync(String(u.password), 10) : bcrypt.hashSync(crypto.randomBytes(12).toString('hex'), 10);
    }
    // entry_scope is only ever changed through PUT /api/users/:id/entry-scope, never by a bulk save.
    run('INSERT INTO users (id,username,password,name,role,staff_id,entry_scope) VALUES (?,?,?,?,?,?,?)',
        [u.id, u.username, pw, u.name, u.role, u.staffId || null, existingEntryScopes[u.id] || null]);
  }

  // LOCATIONS
  run('DELETE FROM locations');
  for (const l of (LOCATIONS || []))
    run('INSERT INTO locations (id,name,rate,mult,notes,rate_history,max_staff,shift_staff,shift_staff_history) VALUES (?,?,?,?,?,?,?,?,?)',
        [l.id, l.name, l.rate, l.mult, l.notes||'', JSON.stringify(l.rateHistory||[]), l.maxStaff||0, Array.isArray(l.shiftStaff) ? JSON.stringify(l.shiftStaff.map(Number)) : '',
         Array.isArray(l.shiftStaffHistory) && l.shiftStaffHistory.length ? JSON.stringify(l.shiftStaffHistory.map(h => ({ from: h.from, staff: h.staff.map(Number), note: String(h.note || '').slice(0, 200) }))) : '']);

  // STAFF — pto_balance is intentionally NEVER taken from the client payload.
  // It's only ever changed through the leave-request endpoints (request/approve),
  // which write it directly to the database. If a bulk save trusted whatever
  // balance number happened to be in the browser's memory, a stale second tab
  // (or one opened before someone else's PTO approval landed) could silently
  // revert an already-approved deduction back to an old value.
  const existingPtoBalances = {};
  all('SELECT id, pto_balance FROM staff').forEach(r => { existingPtoBalances[r.id] = r.pto_balance; });
  run('DELETE FROM staff');
  for (const s of (STAFF || [])) {
    const ptoBalance = existingPtoBalances[s.id] !== undefined ? existingPtoBalances[s.id] : (s.ptoBalance || 0);
    const payType = ['hourly','salary','external'].includes(s.payType) ? s.payType : 'hourly';
    run('INSERT INTO staff (id,first,last,title,type,loc,rate,start,status,pto_balance,pay_type,salary_amount,extra_data) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)',
        [s.id, s.first, s.last, s.title||'DSP', s.type||'Full-Time', s.loc||'', s.rate, s.start, s.status||'Active', ptoBalance, payType, s.salaryAmount||0, staffExtraTo(s)]);
  }

  // SHIFTS
  run('DELETE FROM shifts');
  for (const s of (SHIFTS || [])) {
    const { id, staff, date, start, end, location, hours, regHours, otHours, approved, periodStart, periodEnd, source, shiftStatus, rejectedReason, rejectedBy, rejectedAt, ...rest } = s;
    run(`INSERT INTO shifts (id,staff_id,date,time_in,time_out,loc,hours,reg_hours,ot_hours,approved,period_start,period_end,extra_data,source,shift_status,rejected_reason,rejected_by,rejected_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        [id, staff, date, start||'', end||'',
         location||'', hours||0, regHours||0, otHours||0,
         approved?1:0, periodStart||s.period_start||'', periodEnd||s.period_end||'',
         JSON.stringify(rest), source||'manual', shiftStatus||'active',
         rejectedReason||'', rejectedBy||'', rejectedAt||'']);
  }

  // Blob tables
  run('DELETE FROM pending_approvals');
  for (const r of (PENDING_APPROVALS||[]))
    run('INSERT INTO pending_approvals (id,data) VALUES (?,?)', [r.id||('PA'+Date.now()+Math.random()), JSON.stringify(r)]);

  run('DELETE FROM approved_exceptions');
  for (const r of (APPROVED_EXCEPTIONS||[]))
    run('INSERT INTO approved_exceptions (id,data) VALUES (?,?)', [r.id||('AE'+Date.now()+Math.random()), JSON.stringify(r)]);

  run('DELETE FROM date_correction_log');
  for (const r of (DATE_CORRECTION_LOG||[]))
    run('INSERT INTO date_correction_log (id,data) VALUES (?,?)', [r.id||('DC'+Date.now()+Math.random()), JSON.stringify(r)]);

  run('DELETE FROM deletion_log');
  for (const r of (DELETION_LOG||[]))
    run('INSERT INTO deletion_log (id,data) VALUES (?,?)', [r.id||('DL'+Date.now()+Math.random()), JSON.stringify(r)]);

  run('DELETE FROM payroll_records');
  for (const r of (PAYROLL_RECORDS||[]))
    run('INSERT INTO payroll_records (id,data) VALUES (?,?)', [r.periodStart||('PR'+Date.now()+Math.random()), JSON.stringify(r)]);

  run('DELETE FROM audit_log');
  const sortedAudit = (AUDIT_LOG||[]).slice().sort((a,b) => (a.ts||0) - (b.ts||0));
  const chainedAudit = computeHashChain(sortedAudit.map(r => ({
    id: r.id||('AL'+Date.now()+Math.random()), type: r.type||'', detail: r.detail||'',
    by: r.by||'System', byRole: r.byRole||'system', at: r.at||new Date().toLocaleString(),
    ts: r.ts||Date.now(), meta: r.meta
  })));
  for (const r of chainedAudit)
    run(`INSERT INTO audit_log (id,type,detail,meta,by,by_role,at,ts,hash,action,user_id,created_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
        [r.id, r.type, r.detail, r.meta ? JSON.stringify(r.meta) : '', r.by, r.byRole,
         r.at, r.ts, r.hash, r.type, r.by, new Date(r.ts).toISOString()]);

  persistDB();
}

// ── Employee self-service data scoping ──────────────────────
// An 'employee' role account must NEVER receive another employee's shifts,
// pay data, or PII. Rather than trust the client to hide what it's given
// (which is not real security), this filters the full dataset down to just
// what belongs to the requesting employee's linked staff record BEFORE it
// ever leaves the server. Returned in the same shape as loadDB() so the
// existing client bootstrapping code needs no special-casing.
function scopeDataForEmployee(fullData, staffId) {
  const empty = {
    PAY_CONFIG: fullData.PAY_CONFIG, USERS: [], LOCATIONS: [], STAFF: [], SHIFTS: [],
    PENDING_APPROVALS: [], APPROVED_EXCEPTIONS: [], DATE_CORRECTION_LOG: [],
    DELETION_LOG: [], AUDIT_LOG: [], PAYROLL_RECORDS: [], LEAVE_REQUESTS: [], CLOCK_ENTRIES: []
  };
  if (!staffId) return empty; // employee account not linked to a staff record — safest is to show nothing

  const myStaff = fullData.STAFF.filter(s => s.id === staffId);
  if (!myStaff.length) return empty;

  const myShifts = fullData.SHIFTS.filter(s => s.staff === staffId);
  // Deliberately NOT filtered down to only locations this employee has
  // already worked at — staff sometimes cover shifts at other houses, and
  // they need to see every active location (name, rate, current staffing)
  // to pick one when clocking in, not just their own history. None of this
  // is sensitive per-person data; it's the same operational info already
  // visible to anyone who's ever seen a shift entry.
  const myLocations = fullData.LOCATIONS;

  const myPayrollRecords = fullData.PAYROLL_RECORDS.map(rec => ({
    ...rec,
    rows: (rec.rows || []).filter(r => r.staffId === staffId),
    employeeRows: (rec.employeeRows || []).filter(r => r.staffId === staffId)
  })).filter(rec => rec.employeeRows.length > 0 || rec.rows.length > 0 || !rec.finalized);

  const myLeaveRequests = fullData.LEAVE_REQUESTS.filter(r => r.staffId === staffId);
  const myClockEntries = fullData.CLOCK_ENTRIES.filter(c => c.staffId === staffId);

  return {
    PAY_CONFIG: fullData.PAY_CONFIG,
    USERS: [], // employees don't need account info beyond their own session, already known client-side
    LOCATIONS: myLocations,
    STAFF: myStaff,
    SHIFTS: myShifts,
    PENDING_APPROVALS: fullData.PENDING_APPROVALS.filter(p => p.staffId === staffId),
    APPROVED_EXCEPTIONS: fullData.APPROVED_EXCEPTIONS.filter(a => a.staffId === staffId),
    DATE_CORRECTION_LOG: [], // internal admin audit detail, not needed for self-service
    DELETION_LOG: [],
    AUDIT_LOG: [],
    PAYROLL_RECORDS: myPayrollRecords,
    LEAVE_REQUESTS: myLeaveRequests,
    CLOCK_ENTRIES: myClockEntries
  };
}


// ── Timesheet-entry-only users ("scoped" accounts) ───────────
// A custom role holding `timesheet_scoped` can only work with the Timesheet
// Log, and only for the staff an admin assigns: their own record, individually
// chosen staff, and/or every staff member whose home house is one of the chosen
// houses (for house staff, the shift must also be at one of those houses).
function parseEntryScope(raw) {
  let o = {};
  try { o = raw ? JSON.parse(raw) : {}; } catch (e) { o = {}; }
  const arr = v => Array.isArray(v) ? v.filter(x => typeof x === 'string') : [];
  return { locations: arr(o.locations), staff: arr(o.staff) };
}
function isEntryScoped(user) {
  return !!user && !BUILTIN_ROLE_PERMISSIONS[user.role] && hasPermission(user, 'timesheet_scoped');
}
function getEntryScope(user) {
  const row = get('SELECT entry_scope, staff_id FROM users WHERE id = ?', [user.id]) || {};
  const sc = parseEntryScope(row.entry_scope);
  sc.selfId = row.staff_id || null;
  return sc;
}
// 'self' | 'granted' | 'location' | null
function entryStaffAccess(st, scope) {
  if (!st) return null;
  if (scope.selfId && st.id === scope.selfId) return 'self';
  if (scope.staff.includes(st.id)) return 'granted';
  if (st.loc && scope.locations.includes(st.loc)) return 'location';
  return null;
}
function entryShiftAllowed(shift, staffById, scope) {
  const acc = entryStaffAccess(staffById[shift.staff], scope);
  if (acc === 'self' || acc === 'granted') return true;
  if (acc === 'location') return scope.locations.includes(shift.location);
  return false;
}
// What a scoped user is allowed to receive. No pay rates, no payroll, no other staff.
function scopeDataForEntryUser(full, user) {
  const scope = getEntryScope(user);
  const myStaff = full.STAFF.filter(s => entryStaffAccess(s, scope));
  const ids = new Set(myStaff.map(s => s.id));
  const shifts = full.SHIFTS.filter(s => ids.has(s.staff));
  const locNames = new Set([...scope.locations, ...myStaff.map(s => s.loc), ...shifts.map(s => s.location)]);
  const pc = full.PAY_CONFIG || {};
  return {
    PAY_CONFIG: { anchorDate: pc.anchorDate, periodDays: pc.periodDays, otThreshold: pc.otThreshold,
                  mealBreakThresholdHours: pc.mealBreakThresholdHours, otByLocation: pc.otByLocation,
                  officeBreakMin: pc.officeBreakMin, holidays: pc.holidays, customHolidays: pc.customHolidays, holidayPay: pc.holidayPay, defaultDeductions: [] },
    USERS: [],
    LOCATIONS: full.LOCATIONS.filter(l => locNames.has(l.name))
      .map(l => ({ id: l.id, name: l.name, rate: 0, mult: 1, notes: '', rateHistory: [], maxStaff: 0 })),
    STAFF: myStaff.map(({ rateHistory, filingStatus, w4Step3, w4Step4a, w4Step4b, w4Step4c, w4Step2, preTaxHealth, retirePct, localTaxPct, address, stateTaxOverride, localTaxOverride, ...s }) => ({ ...s, rate: 0, salaryAmount: 0, ptoBalance: 0 })),
    SHIFTS: shifts,
    PENDING_APPROVALS: full.PENDING_APPROVALS.filter(p => ids.has(p.staffId)),
    APPROVED_EXCEPTIONS: full.APPROVED_EXCEPTIONS.filter(a => ids.has(a.staffId)),
    DATE_CORRECTION_LOG: [], DELETION_LOG: [], AUDIT_LOG: [],
    // only what the client needs to know a period is locked — no amounts
    PAYROLL_RECORDS: (full.PAYROLL_RECORDS || []).filter(r => r.confirmed)
      .map(r => ({ periodStart: r.periodStart, periodLabel: r.periodLabel, confirmed: true, finalized: !!r.finalized, rows: [], employeeRows: [] })),
    LEAVE_REQUESTS: [],
    CLOCK_ENTRIES: full.CLOCK_ENTRIES.filter(c => ids.has(c.staffId)),
    EXTERNAL_PAYROLL_ENTRIES: [], CLOCK_BREAKS: [],
    ENTRY_SCOPE: { locations: scope.locations, staffIds: [...scope.staff], selfId: scope.selfId,
                   canDelete: hasPermission(user, 'shifts_delete') }
  };
}
// A scoped user's save never replaces the database. Only their in-scope shifts
// (and the log entries those create) are merged into what is already stored.
function entryScopedSave(existing, incoming, user) {
  const scope = getEntryScope(user);
  const staffById = {}; (existing.STAFF || []).forEach(s => { staffById[s.id] = s; });
  const visible = new Set((existing.STAFF || []).filter(s => entryStaffAccess(s, scope)).map(s => s.id));
  const canDelete = hasPermission(user, 'shifts_delete');
  const exById = {}; (existing.SHIFTS || []).forEach(s => { exById[s.id] = s; });
  const inList = Array.isArray(incoming.SHIFTS) ? incoming.SHIFTS : [];
  const inById = {}; inList.forEach(s => { inById[s.id] = s; });

  const staffErr = validateShifts(inList.filter(s => visible.has(s.staff)), new Set(visible));
  if (staffErr) return { error: staffErr };

  const lockedDates = [];
  const periodDays = (existing.PAY_CONFIG && existing.PAY_CONFIG.periodDays) || 14;
  (existing.PAYROLL_RECORDS || []).filter(r => r.confirmed && r.periodStart).forEach(r => {
    const a = new Date(r.periodStart + 'T00:00:00Z');
    const b = new Date(a.getTime() + (periodDays - 1) * 86400000);
    lockedDates.push([r.periodStart, b.toISOString().slice(0, 10)]);
  });
  const isLocked = d => lockedDates.some(([a, b]) => d >= a && d <= b);

  for (const sh of inList) {
    const ex = exById[sh.id];
    if (!visible.has(sh.staff)) return { error: 'You are not assigned to enter time for that staff member' };
    if (!entryShiftAllowed(sh, staffById, scope)) return { error: `You can only enter time at your assigned house(s) — ${sh.location || 'that location'} is not one of them` };
    if (!ex) {
      if (isLocked(sh.date)) return { error: 'That pay period has been confirmed for payroll and is locked' };
    } else {
      if (!visible.has(ex.staff) || !entryShiftAllowed(ex, staffById, scope)) return { error: 'You cannot change a shift outside your assigned houses/staff' };
      const edited = ['staff', 'date', 'start', 'end', 'location', 'hours'].some(k => String(sh[k]) !== String(ex[k]));
      if (edited && (isLocked(ex.date) || isLocked(sh.date))) return { error: 'That pay period has been confirmed for payroll and is locked' };
      // approval / rejection / source are not theirs to change (a missing value means the default)
      const dflt = { shiftStatus: 'active', source: 'manual', rejectedReason: '', rejectedBy: '', rejectedAt: '' };
      for (const k in dflt)
        if (String(sh[k] === undefined ? dflt[k] : sh[k]) !== String(ex[k] === undefined || ex[k] === null ? dflt[k] : ex[k])) return { error: 'You cannot change approval or rejection status' };
      if (sh.approved !== undefined && !!sh.approved !== !!ex.approved) return { error: 'You cannot change approval or rejection status' };
    }
  }
  const removed = [];
  for (const id in exById) {
    const ex = exById[id];
    if (!visible.has(ex.staff) || inById[id]) continue;
    if (!canDelete) return { error: 'Deleting shifts is not allowed for your account' };
    if (!entryShiftAllowed(ex, staffById, scope)) return { error: 'You cannot delete a shift outside your assigned houses/staff' };
    if (isLocked(ex.date)) return { error: 'That pay period has been confirmed for payroll and is locked' };
    removed.push(id);
  }
  // Shifts of staff outside scope are untouched; in-scope ones come from the client.
  const keptOutside = (existing.SHIFTS || []).filter(s => !visible.has(s.staff));
  const merged = keptOutside.concat(inList);

  // Approvals: they may submit new pending ones for their own staff; approving is not theirs.
  if (deepChanged(sortedById((incoming.APPROVED_EXCEPTIONS || []).filter(a => visible.has(a.staffId))),
                  sortedById((existing.APPROVED_EXCEPTIONS || []).filter(a => visible.has(a.staffId))))) {
    const exAE = (existing.APPROVED_EXCEPTIONS || []).filter(a => visible.has(a.staffId));
    const onlyRemovedWithShift = (incoming.APPROVED_EXCEPTIONS || []).length === exAE.filter(a => !removed.includes(a.shiftId)).length;
    if (!onlyRemovedWithShift) return { error: 'Approving a 24-hour exception needs a supervisor or admin' };
  }
  const exPend = (existing.PENDING_APPROVALS || []);
  const inPend = (incoming.PENDING_APPROVALS || []).filter(p => visible.has(p.staffId));
  const pendMerged = exPend.filter(p => !visible.has(p.staffId))
    .concat(exPend.filter(p => visible.has(p.staffId) && !inPend.find(q => q.id === p.id)))   // they cannot clear a pending approval
    .concat(inPend);
  const aeMerged = (existing.APPROVED_EXCEPTIONS || []).filter(a => !(visible.has(a.staffId) && removed.includes(a.shiftId)));

  return { payload: {
    ...existing,
    SHIFTS: merged,
    PENDING_APPROVALS: pendMerged,
    APPROVED_EXCEPTIONS: aeMerged,
    AUDIT_LOG: incoming.AUDIT_LOG, DELETION_LOG: incoming.DELETION_LOG
  } };
}

// ── Auth middleware ────────────────────────────────────────
function requireAuth(req, res, next) {
  const sessionId = req.cookies && req.cookies[SESSION_COOKIE];
  if (!sessionId) return res.status(401).json({ error: 'Not authenticated' });
  const session = get('SELECT * FROM sessions WHERE id = ?', [sessionId]);
  if (!session || session.expires_at < Date.now()) {
    if (session) { run('DELETE FROM sessions WHERE id = ?', [sessionId]); persistDB(); }
    return res.status(401).json({ error: 'Session expired — please log in again' });
  }
  // Idle timeout: even within the 24hr absolute lifetime, a session that
  // hasn't been used in a while (e.g. a device left unlocked and unattended)
  // is killed early. Activity is tracked in memory and only flushed to disk
  // on the next natural save (or the hourly cleanup job) — writing the whole
  // database to disk on every single authenticated request would be far too
  // expensive given how often this fires.
  const lastActivity = session.last_activity || 0;
  if (lastActivity && Date.now() - lastActivity > SESSION_IDLE_TIMEOUT_MS) {
    run('DELETE FROM sessions WHERE id = ?', [sessionId]); persistDB();
    return res.status(401).json({ error: 'Session timed out from inactivity — please log in again' });
  }
  run('UPDATE sessions SET last_activity = ? WHERE id = ?', [Date.now(), sessionId]);
  const user = get('SELECT id,username,name,role,staff_id FROM users WHERE id = ?', [session.user_id]);
  if (!user) return res.status(401).json({ error: 'Account no longer exists' });
  req.user = { id: user.id, username: user.username, name: user.name, role: user.role, staffId: user.staff_id || null };
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'This action requires an admin account' });
  }
  next();
}

// Same shape as requireAdmin, but checks a specific granular permission
// instead of hardcoding admin — for actions that are reasonable to delegate
// to a custom role (adjusting PTO, creating a backup, exporting data)
// rather than requiring true admin. Deliberately NOT used for the more
// destructive database actions (factory reset, importing a whole new
// database) — those stay on requireAdmin as an intentional, hard-coded
// safety backstop that no custom role can ever be granted around.
function requirePermission(key) {
  return (req, res, next) => {
    if (!hasPermission(req.user, key)) {
      return res.status(403).json({ error: 'You do not have permission for this action' });
    }
    next();
  };
}

// ── Write authorization for the generic /api/db/save endpoint ──────
// Session auth alone only proves *who* is asking — it says nothing about
// *what* they're allowed to change. This checks the incoming payload against
// what's currently stored and rejects role-restricted changes, mirroring the
// client's own userCan() permission map so the UI's rules are actually enforced.
function deepChanged(a, b) { return JSON.stringify(a) !== JSON.stringify(b); }
function sortedById(arr) { return [...(arr||[])].sort((a,b) => String(a.id).localeCompare(String(b.id))); }
function stripPasswords(arr) { return sortedById((arr||[]).map(({ password, ...rest }) => rest)); }

// Validates the actual content of shift records, independent of who's allowed
// to submit them. authorizeSave only checks WHO can add/edit/delete a shift —
// nothing previously checked WHETHER the shift data itself made sense, so a
// malformed payload (negative hours, a staff ID that doesn't exist) could be
// saved without any complaint and quietly corrupt payroll calculations.
function validateShifts(incomingShifts, staffIds) {
  for (const s of (incomingShifts || [])) {
    if (!s.id || typeof s.id !== 'string') return 'A shift is missing a valid ID';
    if (!s.staff || !staffIds.has(s.staff)) return `Shift ${s.id} references a staff member that doesn't exist`;
    if (!s.date || !/^\d{4}-\d{2}-\d{2}$/.test(s.date)) return `Shift ${s.id} has an invalid date`;
    const hours = Number(s.hours);
    if (!Number.isFinite(hours) || hours <= 0 || hours > 24) return `Shift ${s.id} has an invalid hours value (must be 0\u201324)`;
  }
  return null;
}

// maxStaff of 0 means "no limit" everywhere else in the app, so it's
// deliberately allowed here too — only negative, non-integer, or absurdly
// large values get rejected. Without this, a negative value was silently
// being treated as "no limit" by the capacity-check logic (which only
// enforces a cap when maxStaff > 0), which is the opposite of what an admin
// entering a negative number would reasonably expect it to mean.
function parseShiftStaffHistory(json) {
  try { const v = JSON.parse(json || '[]'); return Array.isArray(v) ? v.filter(h => h && typeof h.from === 'string' && Array.isArray(h.staff) && h.staff.length === 3) : []; } catch (e) { return []; }
}
function parseShiftStaff(json) {
  try { const v = JSON.parse(json || 'null'); return Array.isArray(v) && v.length === 3 ? v.map(Number) : null; } catch (e) { return null; }
}
function validateLocations(incomingLocations) {
  for (const l of (incomingLocations || [])) {
    if (l.shiftStaff !== undefined && l.shiftStaff !== null) {
      const ss = l.shiftStaff;
      if (!Array.isArray(ss) || ss.length !== 3 || ss.some(n => !Number.isInteger(Number(n)) || Number(n) < 0 || Number(n) > 20))
        return `${l.name || 'A location'}'s staff per shift must be three whole numbers from 0 to 20`;
    }
    if (l.shiftStaffHistory !== undefined && l.shiftStaffHistory !== null) {
      const hs = l.shiftStaffHistory, seen = new Set();
      if (!Array.isArray(hs) || hs.length > 200) return `${l.name || 'A location'}'s staff per shift changes must be a list of up to 200 dated changes`;
      for (const h of hs) {
        if (!h || typeof h.from !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(h.from) || isNaN(Date.parse(h.from + 'T00:00:00Z')))
          return `${l.name || 'A location'}'s staff per shift change needs a real date`;
        if (seen.has(h.from)) return `${l.name || 'A location'} has two staff per shift changes on ${h.from}`;
        seen.add(h.from);
        if (!Array.isArray(h.staff) || h.staff.length !== 3 || h.staff.some(n => !Number.isInteger(Number(n)) || Number(n) < 0 || Number(n) > 20))
          return `${l.name || 'A location'}'s staff per shift must be three whole numbers from 0 to 20`;
      }
    }
    if (l.maxStaff === undefined || l.maxStaff === null) continue;
    const maxStaff = Number(l.maxStaff);
    if (!Number.isFinite(maxStaff) || !Number.isInteger(maxStaff) || maxStaff < 0 || maxStaff > 100) {
      return `${l.name || 'A location'}'s Max Staff / Shift must be a whole number from 0 (no limit) to 100`;
    }
  }
  return null;
}

// Same class of gap as maxStaff and external payroll amounts: pay rate and
// salary amount drive every payroll calculation for a staff member, so a
// negative or absurd value here isn't a cosmetic issue — it would either
// pay someone nothing/negative or silently blow up a payroll total. $500/hr
// and $100,000/period are deliberately generous ceilings (this isn't meant
// to second-guess a legitimately high rate, just catch a typo or a
// fabricated value — an extra zero is the realistic failure mode here).
// v127 — staff fields kept in staff.extra_data. Only these keys are kept, so the
// column cannot grow with anything else a browser might put on a staff record.
// v141: tempBreak = for a Temporary staff member, take the unpaid break off their weekday shifts (true / false).
// v155: preTaxHealth ($ per pay period), retirePct (% of gross), localTaxPct (% local income tax).
const STAFF_EXTRA_KEYS = ['filingStatus', 'w4Step3', 'w4Step4a', 'w4Step4b', 'w4Step4c', 'locHistory', 'rateHistory', 'tempBreak', 'preTaxHealth', 'retirePct', 'localTaxPct', 'w4Step2', 'address', 'stateTaxOverride', 'localTaxOverride'];
// v158: address = { street, city, state, zip } (mailing address shown on pay stubs).
// v156: w4Step2 = Form W-4 Step 2 box ticked (true / false).
function staffExtraFrom(json) {
  let x = {};
  try { x = JSON.parse(json || '{}') || {}; } catch (e) { x = {}; }
  const out = {};
  STAFF_EXTRA_KEYS.forEach(k => { if (x[k] !== undefined) out[k] = x[k]; });
  return out;
}
function staffExtraTo(s) {
  const out = {};
  STAFF_EXTRA_KEYS.forEach(k => { if (s[k] !== undefined && s[k] !== null && s[k] !== '') out[k] = s[k]; });
  return JSON.stringify(out);
}
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
// v144 — Pay Settings kept in pay_config.extra_data.
const PAY_CONFIG_EXTRA_KEYS = ['officeBreakMin', 'holidays', 'customHolidays', 'holidayPay'];
const HOLIDAY_PAY_TYPES = ['Full-Time', 'Part-Time', 'PRN', 'Temporary'];
const HOLIDAY_KEYS = ['newyear', 'mlk', 'presidents', 'memorial', 'juneteenth', 'independence', 'labor', 'columbus', 'veterans', 'thanksgiving', 'christmas'];
function payConfigExtraFrom(json) {
  let x = {};
  try { x = JSON.parse(json || '{}') || {}; } catch (e) { x = {}; }
  const out = {};
  PAY_CONFIG_EXTRA_KEYS.forEach(k => { if (x[k] !== undefined) out[k] = x[k]; });
  return out;
}
function payConfigExtraTo(pc) {
  const out = {};
  PAY_CONFIG_EXTRA_KEYS.forEach(k => { if (pc && pc[k] !== undefined && pc[k] !== null && pc[k] !== '') out[k] = pc[k]; });
  return JSON.stringify(out);
}
function validatePayConfigExtra(pc) {
  if (!pc) return null;
  if (pc.officeBreakMin !== undefined && pc.officeBreakMin !== null && pc.officeBreakMin !== '') {
    const v = Number(pc.officeBreakMin);
    if (!Number.isFinite(v) || v < 0 || v > 120) return 'The Office break must be from 0 to 120 minutes';
  }
  if (pc.holidays !== undefined && pc.holidays !== null) {
    if (!Array.isArray(pc.holidays) || pc.holidays.some(k => !HOLIDAY_KEYS.includes(k))) return 'The holiday list has a holiday the system does not know';
  }
  if (pc.customHolidays !== undefined && pc.customHolidays !== null) {
    if (!Array.isArray(pc.customHolidays) || pc.customHolidays.length > 200) return 'ASO\'s own holidays must be a list of up to 200 dates';
    for (const h of pc.customHolidays) {
      if (!h || !ISO_DATE.test(String(h.date || '')) || isNaN(Date.parse(h.date + 'T00:00:00Z')) || typeof h.name !== 'string' || !h.name.trim() || h.name.length > 60)
        return 'Each of ASO\'s own holidays needs a real date and a name of up to 60 characters';
    }
  }
  // v146 — holiday pay: { on, hours, types }
  if (pc.holidayPay !== undefined && pc.holidayPay !== null) {
    const hp = pc.holidayPay;
    if (typeof hp !== 'object' || Array.isArray(hp)) return 'Holiday pay settings are not in the right form';
    if (hp.on !== undefined && typeof hp.on !== 'boolean') return 'Holiday pay must be turned on or off';
    if (hp.premium !== undefined && typeof hp.premium !== 'boolean') return 'Time and a half on holidays must be turned on or off';
    if (hp.hours !== undefined) { const h = Number(hp.hours); if (!Number.isFinite(h) || h <= 0 || h > 24) return 'Holiday pay hours must be more than 0 and no more than 24'; }
    if (hp.types !== undefined && (!Array.isArray(hp.types) || hp.types.some(t => !HOLIDAY_PAY_TYPES.includes(t)))) return 'Holiday pay can only be given to Full-Time, Part-Time, PRN or Temporary staff';
  }
  return null;
}
function validateStaffHistory(s, displayName) {
  if (s.locHistory !== undefined) {
    if (!Array.isArray(s.locHistory) || s.locHistory.length > 500) return `${displayName}'s location history is not a valid list`;
    for (const e of s.locHistory) {
      if (!e || !ISO_DATE.test(String(e.effectiveFrom || '')) || typeof e.loc !== 'string' || e.loc.length > 200)
        return `${displayName}'s location history has an entry without a valid location and date`;
    }
  }
  if (s.rateHistory !== undefined) {
    if (!Array.isArray(s.rateHistory) || s.rateHistory.length > 500) return `${displayName}'s pay rate history is not a valid list`;
    for (const e of s.rateHistory) {
      const r = Number(e && e.rate);
      if (!e || !ISO_DATE.test(String(e.effectiveFrom || '')) || !Number.isFinite(r) || r < 0 || r > 500)
        return `${displayName}'s pay rate history has an entry without a valid rate (0 to 500) and date`;
    }
  }
  for (const k of ['w4Step3', 'w4Step4a', 'w4Step4b', 'w4Step4c']) {
    if (s[k] === undefined || s[k] === null || s[k] === '') continue;
    const v = Number(s[k]);
    if (!Number.isFinite(v) || v < 0 || v > 10000000) return `${displayName}'s W-4 amounts must be numbers of 0 or more`;
  }
  if (s.filingStatus !== undefined && s.filingStatus !== null && s.filingStatus !== '' && !['single', 'mfj', 'hoh'].includes(s.filingStatus))
    return `${displayName}'s W-4 filing status is not valid`;
  if (s.tempBreak !== undefined && s.tempBreak !== null && typeof s.tempBreak !== 'boolean')
    return `${displayName}'s break setting must be yes or no`;
  const num = (v, max) => v === undefined || v === null || v === '' || (Number.isFinite(Number(v)) && Number(v) >= 0 && Number(v) <= max);
  if (!num(s.preTaxHealth, 100000) || !num(s.retirePct, 100))
    return `${displayName}'s pre-tax insurance and retirement must be numbers: insurance $0 to $100,000, retirement 0 to 100%`;
  if (!num(s.localTaxPct, 10)) return `${displayName}'s local tax rate must be a number from 0 to 10%`;
  if (!num(s.stateTaxOverride, 100000) || !num(s.localTaxOverride, 100000)) return `${displayName}'s tax override must be a dollar amount from $0 to $100,000`;
  if (s.w4Step2 !== undefined && s.w4Step2 !== null && typeof s.w4Step2 !== 'boolean') return `${displayName}'s W-4 Step 2 setting must be yes or no`;
  if (s.address !== undefined && s.address !== null) {
    const ad = s.address;
    const ok = typeof ad === 'object' && !Array.isArray(ad) && ['street', 'city', 'state', 'zip'].every(k => ad[k] === undefined || (typeof ad[k] === 'string' && ad[k].length <= 100))
      && (!ad.state || /^[A-Z]{2}$/.test(ad.state)) && (!ad.zip || /^\d{5}(-\d{4})?$/.test(ad.zip));
    if (!ok) return `${displayName}'s mailing address is not in the right form (2-letter state, 5-digit ZIP)`;
  }
  return null;
}

function validateStaff(incomingStaff) {
  for (const s of (incomingStaff || [])) {
    const displayName = (s.first && s.last) ? `${s.first} ${s.last}` : 'A staff member';
    const rate = Number(s.rate);
    if (!Number.isFinite(rate) || rate < 0 || rate > 500) {
      return `${displayName}'s pay rate must be a number from 0 to 500`;
    }
    const histErr = validateStaffHistory(s, displayName);
    if (histErr) return histErr;
    if (s.salaryAmount !== undefined && s.salaryAmount !== null && s.salaryAmount !== 0) {
      const salary = Number(s.salaryAmount);
      if (!Number.isFinite(salary) || salary < 0 || salary > 100000) {
        return `${displayName}'s salary amount must be a number from 0 to 100,000`;
      }
    }
  }
  return null;
}

// Catches the exact failure mode a typo would cause: assigning someone to a
// role name that doesn't exist (built-in or custom) doesn't grant them
// nothing dangerous — hasPermission() fails closed — but it silently locks
// that person out with no explanation, which is its own kind of data
// integrity problem in a system managing people's actual paychecks.
function validateUsers(incomingUsers) {
  for (const u of (incomingUsers || [])) {
    if (!u.role || !roleExists(u.role)) {
      return `"${u.name || u.username || 'A user'}" is assigned to "${u.role || '(no role)'}", which isn't a real role \u2014 check for a typo or create that role first`;
    }
  }
  return null;
}

// The client already excludes unapproved Inactive-staff hours from payroll
// using a cache that's refreshed when the Approvals/Payroll pages load —
// but that's a client-side convenience, not real enforcement. This is the
// actual enforcement: independent of whatever the client claims, no
// payroll record can transition to finalized while it includes gross pay
// for a staff member who is currently Inactive and doesn't have an
// explicitly 'approved' flag for that exact period. Runs at the moment of
// finalization specifically (existing.finalized false, incoming true) —
// an already-finalized record isn't re-checked on every subsequent save,
// since by then it's historical record, not something newly being created.
function validatePayrollFinalization(existingRecords, incomingRecords, staffList) {
  const existingByPeriod = {};
  (existingRecords || []).forEach(r => { existingByPeriod[r.periodStart] = r; });
  const staffById = {};
  (staffList || []).forEach(s => { staffById[s.id] = s; });

  for (const rec of (incomingRecords || [])) {
    const was = existingByPeriod[rec.periodStart];
    const isNewlyFinalizing = rec.finalized && (!was || !was.finalized);
    if (!isNewlyFinalizing) continue;

    for (const emp of (rec.employeeRows || [])) {
      if (!emp.gross || emp.gross <= 0) continue;
      const staff = staffById[emp.staffId];
      if (!staff || staff.status !== 'Inactive') continue;
      const flag = get(`SELECT status FROM payroll_inactive_flags WHERE staff_id = ? AND period_start = ?`, [emp.staffId, rec.periodStart]);
      if (!flag || flag.status !== 'approved') {
        return `Cannot finalize this payroll — ${emp.name} is marked Inactive and doesn't have an approved payroll flag for this period. Review it on the Approvals page first.`;
      }
    }
  }
  return null;
}

function authorizeSave(existing, incoming, user) {
  // hasPermission(user, 'x') for the built-in roles resolves to EXACTLY the
  // same admin/supervisor checks this function used before conversion —
  // BUILTIN_ROLE_PERMISSIONS was deliberately built to preserve that. The
  // only actual change in behavior is that a custom role can now be granted
  // these same permissions individually, which it couldn't do at all before.
  const canPayConfig = hasPermission(user, 'payroll_run');
  const canTaxDefaults = hasPermission(user, 'taxes_manage');
  const canLocations = hasPermission(user, 'locations_manage');
  const canStaff = hasPermission(user, 'staff_manage');
  const canUsers = hasPermission(user, 'users_manage');
  const canPayroll = hasPermission(user, 'payroll_run');
  const canAddShift = hasPermission(user, 'shifts_add');
  const canEditShift = hasPermission(user, 'shifts_edit');
  const canDeleteShift = hasPermission(user, 'shifts_delete');
  const canApprovals = hasPermission(user, 'approvals_review_shifts');
  const canDateCorrection = hasPermission(user, 'shifts_date_correction');

  const staffIds = new Set((incoming.STAFF || existing.STAFF || []).map(s => s.id));
  const shiftValidationError = validateShifts(incoming.SHIFTS, staffIds);
  if (shiftValidationError) return shiftValidationError;

  const staffValidationError = validateStaff(incoming.STAFF);
  if (staffValidationError) return staffValidationError;

  const locationValidationError = validateLocations(incoming.LOCATIONS);
  if (locationValidationError) return locationValidationError;

  const userValidationError = validateUsers(incoming.USERS);
  if (userValidationError) return userValidationError;

  const payExtraError = validatePayConfigExtra(incoming.PAY_CONFIG);
  if (payExtraError) return payExtraError;

  // PAY_CONFIG bundles two genuinely different pages' settings into one
  // object — Pay Period Setup (anchor date, period length, OT threshold,
  // meal-break threshold) and Taxes & Benefits (default deductions). They're
  // checked separately here so a custom role granted only taxes_manage can
  // actually save what the Taxes & Benefits page lets them edit, instead of
  // being able to see the page but have every save silently rejected
  // because the server was checking payroll_run for both regardless of
  // which page the change actually came from.
  const incomingPC = incoming.PAY_CONFIG || {}, existingPC = existing.PAY_CONFIG || {};
  const payPeriodFieldsChanged = incomingPC.anchorDate !== existingPC.anchorDate
    || incomingPC.periodDays !== existingPC.periodDays
    || incomingPC.otThreshold !== existingPC.otThreshold
    || incomingPC.mealBreakThresholdHours !== existingPC.mealBreakThresholdHours
    || (incomingPC.otByLocation !== false) !== (existingPC.otByLocation !== false)
    || String(incomingPC.officeBreakMin ?? '') !== String(existingPC.officeBreakMin ?? '')
    || deepChanged(incomingPC.holidays || null, existingPC.holidays || null)
    || deepChanged(incomingPC.customHolidays || null, existingPC.customHolidays || null)
    || deepChanged(incomingPC.holidayPay || null, existingPC.holidayPay || null);
  if (payPeriodFieldsChanged && !canPayConfig)
    return 'Pay period settings can only be changed by an admin account';

  if (deepChanged(incomingPC.defaultDeductions, existingPC.defaultDeductions) && !canPayConfig && !canTaxDefaults)
    return 'Tax and benefit defaults can only be changed by an admin account';

  if (deepChanged(sortedById(incoming.LOCATIONS), sortedById(existing.LOCATIONS)) && !canLocations)
    return 'Locations can only be managed by an admin account';

  if (deepChanged(sortedById(incoming.STAFF), sortedById(existing.STAFF)) && !canStaff)
    return 'Staff records can only be managed by an admin account';

  if (deepChanged(stripPasswords(incoming.USERS), stripPasswords(existing.USERS)) && !canUsers)
    return 'User accounts can only be managed by an admin account';

  if (deepChanged(sortedById((incoming.PAYROLL_RECORDS||[]).map(r=>({...r, id:r.periodStart}))),
                   sortedById((existing.PAYROLL_RECORDS||[]).map(r=>({...r, id:r.periodStart})))) && !canPayroll)
    return 'Payroll can only be managed by an admin account';

  // Unlocking a finalized period is deliberately its own permission, not
  // just "can run payroll" — a role that can confirm and run a new payroll
  // period shouldn't automatically also be able to undo a period someone
  // else already finalized. Checked as its own transition (finalized true
  // to false) so this doesn't interfere with the normal run/finalize flow.
  const canUnlockPayroll = hasPermission(user, 'payroll_unlock');
  const existingPayrollByPeriod = {};
  (existing.PAYROLL_RECORDS || []).forEach(r => { existingPayrollByPeriod[r.periodStart] = r; });
  for (const rec of (incoming.PAYROLL_RECORDS || [])) {
    const was = existingPayrollByPeriod[rec.periodStart];
    const isUnlocking = was && was.finalized && !rec.finalized;
    if (isUnlocking && !canUnlockPayroll) {
      return `Unlocking a finalized payroll period requires the "Unlock Payroll" permission, separate from being able to run payroll`;
    }
  }

  const payrollFinalizationError = validatePayrollFinalization(existing.PAYROLL_RECORDS, incoming.PAYROLL_RECORDS, incoming.STAFF || existing.STAFF);
  if (payrollFinalizationError) return payrollFinalizationError;

  const existingShiftsById = {}; (existing.SHIFTS||[]).forEach(s => { existingShiftsById[s.id] = s; });
  const incomingShiftsById = {}; (incoming.SHIFTS||[]).forEach(s => { incomingShiftsById[s.id] = s; });
  for (const id in incomingShiftsById) {
    const ex = existingShiftsById[id];
    if (!ex) { if (!canAddShift) return 'Adding shifts requires an admin or supervisor account'; }
    else if (deepChanged(incomingShiftsById[id], ex) && !canEditShift) return 'Editing shifts requires an admin or supervisor account';
  }
  for (const id in existingShiftsById) {
    if (!incomingShiftsById[id] && !canDeleteShift) return 'Deleting shifts requires an admin account';
  }

  // These were previously unchecked entirely — any authenticated role, including
  // 'viewer' (meant to be strictly read-only), could fabricate a fake approved
  // exception or silently wipe a pending 24-hour violation via a raw API call
  // that never touched the UI. Matches the same admin/supervisor gate the
  // Approvals page itself uses.
  if (deepChanged(sortedById(incoming.PENDING_APPROVALS), sortedById(existing.PENDING_APPROVALS)) && !canApprovals)
    return 'Managing pending approvals requires an admin or supervisor account';

  if (deepChanged(sortedById(incoming.APPROVED_EXCEPTIONS), sortedById(existing.APPROVED_EXCEPTIONS)) && !canApprovals)
    return 'Managing approved exceptions requires an admin or supervisor account';

  // Date corrections and deletion history are only ever legitimately created by
  // admin-only actions (Pay Period Setup's date-correction tool, and shift
  // deletion) — same reasoning as above, a lower-severity but real gap since
  // these logs weren't checked at all before.
  if ((incoming.DATE_CORRECTION_LOG||[]).length > (existing.DATE_CORRECTION_LOG||[]).length && !canDateCorrection)
    return 'Date corrections require an admin account';

  if ((incoming.DELETION_LOG||[]).length > (existing.DELETION_LOG||[]).length && !canDeleteShift)
    return 'Recording a deletion requires an admin account';

  return null; // authorized
}

// ── Append-only protection for history/log tables ──────────────────
// A generic full-replace save should never be able to shrink these — that
// would mean an authenticated user (of any role) could erase the audit trail,
// deletion log, or date-correction log simply by sending a shorter array.
function mergeAppendOnly(existingArr, incomingArr, tsField) {
  const existing = existingArr || [];
  const incoming = incomingArr || [];
  const hasIds = existing.every(e => e && e.id) && incoming.every(e => e && e.id);
  if (hasIds) {
    const byId = {};
    existing.forEach(e => { byId[e.id] = e; });
    incoming.forEach(e => { byId[e.id] = e; });
    const merged = Object.values(byId);
    if (tsField) merged.sort((a,b) => (b[tsField]||0) > (a[tsField]||0) ? 1 : -1);
    return merged;
  }
  // No reliable id on this log (e.g. DATE_CORRECTION_LOG) — dedupe by content instead
  const seen = new Set(existing.map(e => JSON.stringify(e)));
  const merged = existing.slice();
  incoming.forEach(e => { const k = JSON.stringify(e); if (!seen.has(k)) { merged.push(e); seen.add(k); } });
  return merged;
}

// ── Start everything ───────────────────────────────────────
async function main() {
  // Init sql.js
  const SQL = await initSqlJs();

  // Load existing DB file or create fresh
  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(fileBuffer);
    console.log('[ASO DB] Loaded existing database from', DB_PATH);
  } else {
    db = new SQL.Database();
    console.log('[ASO DB] Creating new database at', DB_PATH);
  }

  createSchema();

  // Seed if empty
  const hasConfig = get('SELECT COUNT(*) as c FROM pay_config').c;
  if (!hasConfig) {
    console.log('[ASO DB] First run — seeding defaults...');
    saveDB(DEFAULT_SEED);
    console.log('[ASO DB] Seed complete.');
  } else {
    const counts = {
      shifts: get('SELECT COUNT(*) as c FROM shifts').c,
      staff:  get('SELECT COUNT(*) as c FROM staff').c,
    };
    console.log(`[ASO DB] Ready — ${counts.staff} staff, ${counts.shifts} shifts`);
  }

  // Periodic cleanup of expired sessions (every hour)
  setInterval(() => {
    try {
      run('DELETE FROM sessions WHERE expires_at < ? OR (last_activity > 0 AND ? - last_activity > ?)',
          [Date.now(), Date.now(), SESSION_IDLE_TIMEOUT_MS]);
      persistDB();
    } catch (e) { /* ignore */ }
  }, 60 * 60 * 1000);

  // Automatic daily backup, plus one at startup so a fresh deploy always has
  // at least one snapshot without waiting a full day.
  try { createBackup('auto'); console.log('[ASO Backup] Startup snapshot created'); }
  catch (e) { console.warn('[ASO Backup] Startup snapshot failed:', e.message); }
  setInterval(() => {
    try { createBackup('auto'); console.log('[ASO Backup] Daily snapshot created'); }
    catch (e) { console.warn('[ASO Backup] Daily snapshot failed:', e.message); }
  }, 24 * 60 * 60 * 1000);

  // ── Express App ──────────────────────────────────────────
  const app = express();
  app.set('trust proxy', 1); // Render sits behind a proxy — needed for correct secure-cookie/IP detection
  app.use(helmet({ contentSecurityPolicy: false })); // CSP off: this app is one big self-contained HTML file with inline scripts
  app.use(express.json({ limit: '10mb' }));
  app.use(cookieParser());

  // Rate-limited by IP, which matters here specifically: staff at the same
  // house share one WiFi connection, and several people logging in around a
  // shift change could plausibly hit a low shared limit together even with
  // no malicious intent. 60/15min still blocks a real brute-force attempt
  // (a genuine attacker trying hundreds of passwords) while giving a house
  // with a dozen-plus staff realistic headroom for normal daily use.
  // Rate limits are unchanged in production. The only thing IS_TEST_ENV
  // affects is the ceiling itself — tests run many requests from one IP in
  // a tight loop (simulating many different people in quick succession),
  // which isn't the pattern this limiter exists to catch. This does NOT
  // disable rate limiting for tests, it just sets a realistic ceiling for
  // an automated test run instead of a single real user's normal pace.
  const IS_TEST_ENV = process.env.NODE_ENV === 'test';

  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: IS_TEST_ENV ? 1000 : 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many login attempts from this network — please wait a few minutes and try again' }
  });

  const writeLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: IS_TEST_ENV ? 1000 : 40,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests — please wait a few minutes and try again' }
  });

  app.get('/', (req, res) => {
    if (fs.existsSync(HTML_FILE)) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.sendFile(HTML_FILE);
    } else {
      res.status(404).send(`
        <h2>ASO OT System — Setup Required</h2>
        <p>Place <code>ASO_OT_SYSTEM_SQL.html</code> in the same folder as server.js.</p>
        <p>Expected path: <code>${HTML_FILE}</code></p>
      `);
    }
  });

  // ── Auth routes ────────────────────────────────────────
  app.post('/api/auth/login', loginLimiter, async (req, res) => {
    try {
      const { username, password } = req.body || {};
      if (!username || !password) return res.status(400).json({ error: 'Username and password required' });

      const user = get('SELECT * FROM users WHERE username = ?', [String(username).trim().toLowerCase()]);
      if (!user) return res.status(401).json({ error: 'Invalid username or password' });

      const ok = await verifyPassword(user.password, password);
      if (!ok) return res.status(401).json({ error: 'Invalid username or password' });

      // Transparently upgrade legacy password hashes to bcrypt on successful login
      if (!isBcryptHash(user.password)) {
        run('UPDATE users SET password = ? WHERE id = ?', [bcrypt.hashSync(password, 10), user.id]);
      }

      const sessionId = crypto.randomBytes(32).toString('hex');
      const expiresAt = Date.now() + SESSION_TTL_MS;
      run('INSERT INTO sessions (id, user_id, expires_at, last_activity) VALUES (?,?,?,?)', [sessionId, user.id, expiresAt, Date.now()]);
      persistDB();

      // CHANGE (per request): no maxAge here means this is a browser-session
      // cookie — it's cleared automatically when the browser fully closes,
      // so closing and reopening always requires logging in again. The
      // server-side session row still expires after SESSION_TTL_MS (24h)
      // and the idle timeout separately, as a backstop for anyone who
      // leaves a tab open without closing the browser.
      res.cookie(SESSION_COOKIE, sessionId, {
        httpOnly: true, sameSite: 'lax', secure: IS_PROD, path: '/'
      });
      res.json({ ok: true, user: { id: user.id, username: user.username, name: user.name, role: user.role, staffId: user.staff_id || null } });
    } catch (e) {
      console.error('Login error:', e);
      res.status(500).json({ error: 'Login failed' });
    }
  });

  app.post('/api/auth/logout', (req, res) => {
    const sessionId = req.cookies && req.cookies[SESSION_COOKIE];
    if (sessionId) { run('DELETE FROM sessions WHERE id = ?', [sessionId]); persistDB(); }
    res.clearCookie(SESSION_COOKIE, { path: '/' });
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireAuth, (req, res) => {
    res.json({ user: req.user });
  });

  // Self-service (or admin-on-behalf-of) password change — the only way a
  // password is ever set for an EXISTING account. See saveDB() for why.
  app.post('/api/users/:id/password', requireAuth, writeLimiter, (req, res) => {
    try {
      const targetId = req.params.id;
      const { password } = req.body || {};
      if (!password || password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters' });
      if (req.user.id !== targetId && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Not authorized to change this password' });
      }
      const target = get('SELECT id FROM users WHERE id = ?', [targetId]);
      if (!target) return res.status(404).json({ error: 'User not found' });
      run('UPDATE users SET password = ? WHERE id = ?', [bcrypt.hashSync(password, 10), targetId]);
      persistDB();
      res.json({ ok: true });
    } catch (e) {
      console.error('Password change error:', e);
      res.status(500).json({ error: 'Password change failed' });
    }
  });

  // ── Custom roles / granular permissions ──────────────────
  // Creating, editing, or deleting a role requires 'roles_manage' — held
  // only by admin among the built-in roles, and only grantable to a custom
  // role by an admin (see the privilege-escalation check in POST below).
  // ── Inactive staff with worked shifts ─────────────────────
  // A staff member marked Inactive who still has shift hours for a period
  // (worked before deactivation, or came back for a one-off shift) needs an
  // explicit decision before those hours can affect payroll — never a
  // silent include or a silent drop. The client detects candidates using
  // its own period logic and reports them here; the server independently
  // re-verifies the staff member is actually Inactive before accepting a
  // flag, rather than trusting the client's claim.
  app.post('/api/inactive-flags', requireAuth, writeLimiter, (req, res) => {
    if (!hasPermission(req.user, 'approvals_review_shifts')) {
      return res.status(403).json({ error: 'Not authorized to flag payroll items' });
    }
    try {
      const { staffId, periodStart } = req.body || {};
      const staff = get('SELECT * FROM staff WHERE id = ?', [staffId]);
      if (!staff) return res.status(400).json({ error: 'Unknown staff member' });
      if (staff.status === 'Active') return res.status(400).json({ error: 'This staff member is Active \u2014 nothing to flag' });
      if (!/^\d{4}-\d{2}-\d{2}$/.test(periodStart)) return res.status(400).json({ error: 'Invalid period' });

      const existing = get('SELECT id FROM payroll_inactive_flags WHERE staff_id = ? AND period_start = ?', [staffId, periodStart]);
      if (existing) return res.json({ ok: true, id: existing.id, alreadyExisted: true });

      const id = 'FLAG' + Date.now() + Math.random().toString(36).slice(2,6);
      run('INSERT INTO payroll_inactive_flags (id,staff_id,period_start,status,created_at) VALUES (?,?,?,\'pending\',?)',
        [id, staffId, periodStart, new Date().toISOString()]);
      writeAuditLog('INACTIVE_STAFF_FLAGGED', `${staff.first} ${staff.last} (Inactive) has shift hours in period starting ${periodStart} \u2014 flagged for payroll review`, req.user);
      persistDB();
      res.json({ ok: true, id, alreadyExisted: false });
    } catch(e) { res.status(500).json({ error: e.message }); }
  });

  app.get('/api/inactive-flags', requireAuth, (req, res) => {
    if (!hasPermission(req.user, 'approvals_review_shifts')) {
      return res.status(403).json({ error: 'Not authorized to view payroll flags' });
    }
    try {
      const rows = all('SELECT * FROM payroll_inactive_flags ORDER BY created_at DESC');
      res.json({ flags: rows.map(r => ({
        id: r.id, staffId: r.staff_id, periodStart: r.period_start, status: r.status,
        notes: r.notes, reviewedBy: r.reviewed_by, reviewedAt: r.reviewed_at, createdAt: r.created_at
      })) });
    } catch(e) { res.status(500).json({ error: e.message }); }
  });

  app.post('/api/inactive-flags/:id/review', requireAuth, writeLimiter, (req, res) => {
    if (!hasPermission(req.user, 'approvals_review_shifts')) {
      return res.status(403).json({ error: 'Not authorized to review payroll flags' });
    }
    try {
      const { action, notes } = req.body || {};
      if (action !== 'approve' && action !== 'deny') return res.status(400).json({ error: 'Invalid action' });
      const flag = get('SELECT * FROM payroll_inactive_flags WHERE id = ?', [req.params.id]);
      if (!flag) return res.status(404).json({ error: 'Flag not found' });
      const staff = get('SELECT * FROM staff WHERE id = ?', [flag.staff_id]);
      const safeNotes = typeof notes === 'string' ? notes.slice(0, 500) : '';

      run(`UPDATE payroll_inactive_flags SET status = ?, notes = ?, reviewed_by = ?, reviewed_at = ? WHERE id = ?`,
        [action === 'approve' ? 'approved' : 'denied', safeNotes, req.user.name, new Date().toISOString(), req.params.id]);
      writeAuditLog(action === 'approve' ? 'INACTIVE_STAFF_PAYROLL_APPROVED' : 'INACTIVE_STAFF_PAYROLL_DENIED',
        `${req.user.name} ${action === 'approve' ? 'approved including' : 'denied including'} ${staff ? staff.first+' '+staff.last : flag.staff_id}'s hours (Inactive) for period ${flag.period_start} in payroll${safeNotes ? ' \u2014 ' + safeNotes : ''}`,
        req.user);
      persistDB();
      res.json({ ok: true });
    } catch(e) { res.status(500).json({ error: e.message }); }
  });

  // ── External payroll entries ───────────────────────────────
  // For staff whose hours are tracked in a completely separate program
  // (a different group under the same company, biweekly, no clock in/out
  // in this system at all) but whose pay still needs to land in the same
  // final payroll run as everyone else. One entry per staff+period,
  // entered manually from whatever the other program reports.
  app.post('/api/external-payroll', requireAuth, writeLimiter, (req, res) => {
    if (!hasPermission(req.user, 'payroll_run')) {
      return res.status(403).json({ error: 'Not authorized to enter external payroll amounts' });
    }
    try {
      const { staffId, periodStart, hours, amount, notes } = req.body || {};
      const staff = get('SELECT * FROM staff WHERE id = ?', [staffId]);
      if (!staff) return res.status(400).json({ error: 'Unknown staff member' });
      if (staff.pay_type !== 'external') return res.status(400).json({ error: 'This staff member is not set to External pay type' });
      if (!/^\d{4}-\d{2}-\d{2}$/.test(periodStart)) return res.status(400).json({ error: 'Invalid period' });
      const numAmount = Number(amount);
      if (!Number.isFinite(numAmount) || numAmount < 0 || numAmount > 100000) {
        return res.status(400).json({ error: 'Amount must be a number from 0 to 100,000' });
      }
      const numHours = Number(hours) || 0;
      if (numHours < 0 || numHours > 400) return res.status(400).json({ error: 'Hours must be 0 to 400' });
      const safeNotes = typeof notes === 'string' ? notes.slice(0, 300) : '';

      const existing = get('SELECT id FROM external_payroll_entries WHERE staff_id = ? AND period_start = ?', [staffId, periodStart]);
      const now = new Date().toISOString();
      if (existing) {
        run('UPDATE external_payroll_entries SET hours = ?, amount = ?, notes = ?, entered_by = ?, entered_at = ? WHERE id = ?',
          [numHours, numAmount, safeNotes, req.user.name, now, existing.id]);
        writeAuditLog('EXTERNAL_PAYROLL_UPDATED', `${req.user.name} updated ${staff.first} ${staff.last}'s external payroll entry for period ${periodStart}: $${numAmount.toFixed(2)}`, req.user);
        persistDB();
        return res.json({ ok: true, id: existing.id });
      }
      const id = 'EXT' + Date.now() + Math.random().toString(36).slice(2,6);
      run('INSERT INTO external_payroll_entries (id,staff_id,period_start,hours,amount,notes,entered_by,entered_at) VALUES (?,?,?,?,?,?,?,?)',
        [id, staffId, periodStart, numHours, numAmount, safeNotes, req.user.name, now]);
      writeAuditLog('EXTERNAL_PAYROLL_ENTERED', `${req.user.name} entered ${staff.first} ${staff.last}'s external payroll for period ${periodStart}: $${numAmount.toFixed(2)}`, req.user);
      persistDB();
      res.json({ ok: true, id });
    } catch(e) { res.status(500).json({ error: e.message }); }
  });

  app.get('/api/external-payroll', requireAuth, (req, res) => {
    if (!hasPermission(req.user, 'payroll_run') && !hasPermission(req.user, 'payroll_view')) {
      return res.status(403).json({ error: 'Not authorized to view external payroll entries' });
    }
    try {
      const rows = all('SELECT * FROM external_payroll_entries ORDER BY period_start DESC');
      res.json({ entries: rows.map(r => ({
        id: r.id, staffId: r.staff_id, periodStart: r.period_start, hours: r.hours || 0,
        amount: r.amount, notes: r.notes, enteredBy: r.entered_by, enteredAt: r.entered_at
      })) });
    } catch(e) { res.status(500).json({ error: e.message }); }
  });


  // Who a "timesheet entry only" user may enter time for. Admin-only (users_manage).
  app.put('/api/users/:id/entry-scope', requireAuth, writeLimiter, (req, res) => {
    if (!hasPermission(req.user, 'users_manage')) return res.status(403).json({ error: 'Not authorized to manage user accounts' });
    try {
      const u = get('SELECT * FROM users WHERE id = ?', [req.params.id]);
      if (!u) return res.status(404).json({ error: 'User not found' });
      if (BUILTIN_ROLE_PERMISSIONS[u.role] || !hasPermission({ role: u.role }, 'timesheet_scoped'))
        return res.status(400).json({ error: 'This user is not on a "timesheet entry only" role' });
      const { locations, staff, staffId } = req.body || {};
      const locNames = new Set(all('SELECT name FROM locations').map(r => r.name));
      const staffIds = new Set(all('SELECT id FROM staff').map(r => r.id));
      const locs = (Array.isArray(locations) ? locations : []).filter(x => locNames.has(x));
      const stf = (Array.isArray(staff) ? staff : []).filter(x => staffIds.has(x));
      const self = staffId ? String(staffId) : null;
      if (self && !staffIds.has(self)) return res.status(400).json({ error: 'That staff record does not exist' });
      run('UPDATE users SET entry_scope = ?, staff_id = ? WHERE id = ?', [JSON.stringify({ locations: locs, staff: stf }), self, u.id]);
      writeAuditLog('ENTRY_SCOPE_SET', `${req.user.name} set timesheet access for @${u.username}: houses [${locs.join(', ') || 'none'}], staff [${stf.join(', ') || 'none'}], own record ${self || 'none'}`, req.user);
      persistDB();
      res.json({ ok: true, entryScope: { locations: locs, staff: stf }, staffId: self });
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  app.get('/api/permissions', requireAuth, (req, res) => {
    // The full taxonomy and what the built-in roles have, so the client can
    // render a real permission matrix instead of a hardcoded guess.
    res.json({ allPermissions: ALL_PERMISSIONS, builtinRoles: BUILTIN_ROLE_PERMISSIONS });
  });

  // A user's own resolved permission list — works identically for built-in
  // and custom roles, so the client never needs to know which kind of role
  // it's looking at, just what it's actually allowed to do.
  app.get('/api/my-permissions', requireAuth, (req, res) => {
    const out = { role: req.user.role, permissions: getRolePermissions(req.user.role) };
    if (isEntryScoped(req.user)) {
      const sc = getEntryScope(req.user);
      out.entryScope = { locations: sc.locations, staffIds: sc.staff, selfId: sc.selfId };
    }
    res.json(out);
  });

  app.get('/api/roles', requireAuth, (req, res) => {
    try {
      const rows = all('SELECT * FROM roles ORDER BY name ASC');
      res.json({ roles: rows.map(r => ({
        id: r.id, name: r.name, permissions: JSON.parse(r.permissions || '[]'),
        createdBy: r.created_by, createdAt: r.created_at
      })) });
    } catch(e) { res.status(500).json({ error: e.message }); }
  });

  app.post('/api/roles', requireAuth, writeLimiter, (req, res) => {
    if (!hasPermission(req.user, 'roles_manage')) return res.status(403).json({ error: 'Not authorized to manage roles' });
    try {
      const { name, permissions } = req.body || {};
      const trimmedName = typeof name === 'string' ? name.trim() : '';
      if (trimmedName.length < 2 || trimmedName.length > 40) return res.status(400).json({ error: 'Role name must be 2-40 characters' });
      if (BUILTIN_ROLE_PERMISSIONS[trimmedName.toLowerCase()]) return res.status(400).json({ error: `"${trimmedName}" is a built-in role name and can't be reused` });
      if (roleExists(trimmedName)) return res.status(400).json({ error: 'A role with this name already exists' });
      if (!Array.isArray(permissions)) return res.status(400).json({ error: 'Permissions must be a list' });
      // Only real, recognized permission keys can ever be stored — this is
      // the actual privilege-escalation guard: even if something upstream
      // is compromised or buggy, a role can never be granted a permission
      // that doesn't exist in ALL_PERMISSIONS.
      const validPerms = normalizeRolePerms(permissions.filter(p => ALL_PERMISSIONS.includes(p)));
      // A custom role can only ever be granted roles_manage by an existing
      // holder of roles_manage (i.e. today, only admin) — otherwise someone
      // with a lesser permission set could create a role that out-ranks
      // their own and assign themselves to it.
      if (validPerms.includes('roles_manage') && !hasPermission(req.user, 'roles_manage')) {
        return res.status(403).json({ error: 'You cannot grant a permission you do not hold yourself' });
      }

      const id = 'ROLE' + Date.now() + Math.random().toString(36).slice(2,6);
      run('INSERT INTO roles (id,name,permissions,created_by,created_at) VALUES (?,?,?,?,?)',
        [id, trimmedName, JSON.stringify(validPerms), req.user.name, new Date().toISOString()]);
      writeAuditLog('ROLE_CREATED', `${req.user.name} created role "${trimmedName}" with permissions: ${validPerms.join(', ') || '(none)'}`, req.user);
      persistDB();
      res.json({ ok: true, id });
    } catch(e) { res.status(500).json({ error: e.message }); }
  });

  app.put('/api/roles/:id', requireAuth, writeLimiter, (req, res) => {
    if (!hasPermission(req.user, 'roles_manage')) return res.status(403).json({ error: 'Not authorized to manage roles' });
    try {
      const existing = get('SELECT * FROM roles WHERE id = ?', [req.params.id]);
      if (!existing) return res.status(404).json({ error: 'Role not found' });
      const { permissions } = req.body || {};
      if (!Array.isArray(permissions)) return res.status(400).json({ error: 'Permissions must be a list' });
      const validPerms = normalizeRolePerms(permissions.filter(p => ALL_PERMISSIONS.includes(p)));
      if (validPerms.includes('roles_manage') && !hasPermission(req.user, 'roles_manage')) {
        return res.status(403).json({ error: 'You cannot grant a permission you do not hold yourself' });
      }
      run('UPDATE roles SET permissions = ? WHERE id = ?', [JSON.stringify(validPerms), req.params.id]);
      writeAuditLog('ROLE_UPDATED', `${req.user.name} updated role "${existing.name}" \u2014 permissions now: ${validPerms.join(', ') || '(none)'}`, req.user);
      persistDB();
      res.json({ ok: true });
    } catch(e) { res.status(500).json({ error: e.message }); }
  });

  app.delete('/api/roles/:id', requireAuth, writeLimiter, (req, res) => {
    if (!hasPermission(req.user, 'roles_manage')) return res.status(403).json({ error: 'Not authorized to manage roles' });
    try {
      const existing = get('SELECT * FROM roles WHERE id = ?', [req.params.id]);
      if (!existing) return res.status(404).json({ error: 'Role not found' });
      const inUse = get('SELECT COUNT(*) as c FROM users WHERE role = ?', [existing.name]);
      if (inUse && inUse.c > 0) return res.status(400).json({ error: `${inUse.c} user${inUse.c!==1?'s are':' is'} still assigned to this role \u2014 reassign them first` });
      run('DELETE FROM roles WHERE id = ?', [req.params.id]);
      writeAuditLog('ROLE_DELETED', `${req.user.name} deleted role "${existing.name}"`, req.user);
      persistDB();
      res.json({ ok: true });
    } catch(e) { res.status(500).json({ error: e.message }); }
  });

  // ── Data routes (all require a valid session) ───────────
  app.get('/api/db/load', requireAuth, (req, res) => {
    try {
      const data = loadDB();
      if (req.user.role === 'employee') {
        return res.json(scopeDataForEmployee(data, req.user.staffId));
      }
      if (isEntryScoped(req.user)) return res.json(scopeDataForEntryUser(data, req.user));
      res.json(data);
    }
    catch(e) { console.error('Load error:', e); res.status(500).json({ error: e.message }); }
  });

  app.post('/api/db/save', requireAuth, (req, res) => {
    try {
      if (req.user.role === 'employee') {
        return res.status(403).json({ error: 'Employee accounts cannot modify shared data directly' });
      }
      const existing = loadDB();
      let payload;
      if (isEntryScoped(req.user)) {
        const r = entryScopedSave(existing, req.body || {}, req.user);
        if (r.error) return res.status(403).json({ error: r.error });
        payload = r.payload;
      } else {
        const denyReason = authorizeSave(existing, req.body, req.user);
        if (denyReason) return res.status(403).json({ error: denyReason });
        payload = { ...req.body };
      }
      payload.AUDIT_LOG          = mergeAppendOnly(existing.AUDIT_LOG, payload.AUDIT_LOG, 'ts');
      payload.DELETION_LOG       = mergeAppendOnly(existing.DELETION_LOG, payload.DELETION_LOG);
      payload.DATE_CORRECTION_LOG = mergeAppendOnly(existing.DATE_CORRECTION_LOG, payload.DATE_CORRECTION_LOG);

      saveDB(payload);
      res.json({ ok: true, ts: new Date().toISOString() });
    }
    catch(e) { console.error('Save error:', e); res.status(500).json({ error: e.message }); }
  });

  app.post('/api/db/reset', requireAuth, requireAdmin, (req, res) => {
    try {
      const tables = ['pay_config','users','locations','staff','shifts',
                      'pending_approvals','approved_exceptions',
                      'date_correction_log','deletion_log','payroll_records','audit_log','sessions'];
      for (const t of tables) run(`DELETE FROM ${t}`);
      saveDB(DEFAULT_SEED);
      res.clearCookie(SESSION_COOKIE, { path: '/' });
      res.json({ ok: true });
    } catch(e) { res.status(500).json({ error: e.message }); }
  });

  app.get('/api/db/export', requireAuth, requirePermission('data_export'), (req, res) => {
    try {
      const data = { ...loadDB(), exportedAt: new Date().toISOString(), version: 10 };
      const now = new Date();
      const dateLabel = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
      res.setHeader('Content-Disposition', `attachment; filename="ASO_backup_${dateLabel}.json"`);
      res.json(data);
    } catch(e) { res.status(500).json({ error: e.message }); }
  });

  app.post('/api/db/import', requireAuth, requireAdmin, (req, res) => {
    try {
      const data = req.body;
      if (!Array.isArray(data.SHIFTS) || !Array.isArray(data.STAFF)) {
        return res.status(400).json({ error: 'Invalid backup — SHIFTS and STAFF must be present' });
      }
      const staffIds = new Set(data.STAFF.map(s => s.id));
      const shiftError = validateShifts(data.SHIFTS, staffIds);
      if (shiftError) return res.status(400).json({ error: `Backup contains invalid shift data: ${shiftError}` });
      saveDB(data);
      res.json({ ok: true, shifts: data.SHIFTS.length, staff: data.STAFF.length });
    } catch(e) { res.status(500).json({ error: e.message }); }
  });

  // ── Automatic + manual database backups (separate from the JSON export
  //    above — these are raw SQLite snapshots stored on the server's disk) ──
  // ── Leave requests (PTO) ─────────────────────────────────
  // Full list — admin/supervisor only, for reviewing requests.
  app.get('/api/leave-requests', requireAuth, (req, res) => {
    if (!hasPermission(req.user, 'approvals_review_leave')) {
      return res.status(403).json({ error: 'Not authorized to view all leave requests' });
    }
    try {
      const rows = all('SELECT * FROM leave_requests ORDER BY requested_at DESC');
      res.json({ leaveRequests: rows.map(r => ({
        id: r.id, staffId: r.staff_id, type: r.type, startDate: r.start_date, endDate: r.end_date,
        hours: r.hours, status: r.status, notes: r.notes, requestedBy: r.requested_by,
        requestedAt: r.requested_at, reviewedBy: r.reviewed_by, reviewedAt: r.reviewed_at
      })) });
    } catch(e) { res.status(500).json({ error: e.message }); }
  });

  // Create a request. Employees can only ever create one for themselves — the
  // staffId in the request body is ignored for employee accounts and forced
  // to their own linked staff record server-side. Admin/supervisor can log
  // PTO on behalf of anyone, and their entries are auto-approved immediately
  // (they already have the authority to grant it) with the balance deducted.
  const LEAVE_TYPES = ['vacation', 'sick', 'personal'];
  const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

  app.post('/api/leave-requests', requireAuth, writeLimiter, (req, res) => {
    try {
      const isStaffAction = hasPermission(req.user, 'approvals_review_leave');
      const staffId = isStaffAction ? (req.body.staffId || req.user.staffId) : req.user.staffId;
      if (!staffId) return res.status(400).json({ error: 'No staff record linked to this account' });

      const { type, startDate, endDate, notes } = req.body || {};
      const hours = Number(req.body && req.body.hours);

      if (!LEAVE_TYPES.includes(type)) {
        return res.status(400).json({ error: 'Type must be vacation, sick, or personal' });
      }
      if (!ISO_DATE_RE.test(startDate) || !ISO_DATE_RE.test(endDate)) {
        return res.status(400).json({ error: 'Dates must be valid (YYYY-MM-DD)' });
      }
      if (endDate < startDate) {
        return res.status(400).json({ error: 'End date must be on or after the start date' });
      }
      if (!Number.isFinite(hours) || hours <= 0 || hours > 500) {
        return res.status(400).json({ error: 'Hours must be a positive number (500 or fewer)' });
      }
      const safeNotes = typeof notes === 'string' ? notes.slice(0, 500) : '';

      const staff = get('SELECT * FROM staff WHERE id = ?', [staffId]);
      if (!staff) return res.status(404).json({ error: 'Staff record not found' });

      const id = 'LV' + Date.now() + Math.random().toString(36).slice(2,6);
      const status = isStaffAction ? 'approved' : 'pending';
      const now = new Date().toLocaleString();
      run(`INSERT INTO leave_requests (id,staff_id,type,start_date,end_date,hours,status,notes,requested_by,requested_at,reviewed_by,reviewed_at)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
        [id, staffId, type, startDate, endDate, hours, status, safeNotes, req.user.name, now,
         isStaffAction ? req.user.name : '', isStaffAction ? now : '']);

      if (isStaffAction) {
        run('UPDATE staff SET pto_balance = pto_balance - ? WHERE id = ?', [hours, staffId]);
      }
      writeAuditLog(
        isStaffAction ? 'LEAVE_LOGGED' : 'LEAVE_REQUESTED',
        `${req.user.name} ${isStaffAction ? 'logged' : 'requested'} ${hours}h ${type} for ${staff.first} ${staff.last} (${startDate} to ${endDate})`,
        req.user
      );
      persistDB();
      res.json({ ok: true, id, status });
    } catch(e) { res.status(500).json({ error: e.message }); }
  });

  // Approve/deny a pending request — admin/supervisor only. Approving deducts
  // the hours from the employee's PTO balance at review time (not request time),
  // since a denied request should never have touched the balance.
  app.post('/api/leave-requests/:id/review', requireAuth, writeLimiter, (req, res) => {
    if (!hasPermission(req.user, 'approvals_review_leave')) {
      return res.status(403).json({ error: 'Not authorized to review leave requests' });
    }
    try {
      const { action } = req.body || {};
      if (action !== 'approve' && action !== 'deny') return res.status(400).json({ error: 'Invalid action' });
      const reqRow = get('SELECT * FROM leave_requests WHERE id = ?', [req.params.id]);
      if (!reqRow) return res.status(404).json({ error: 'Request not found' });
      if (reqRow.status !== 'pending') return res.status(400).json({ error: 'This request has already been reviewed' });

      const now = new Date().toLocaleString();
      run('UPDATE leave_requests SET status = ?, reviewed_by = ?, reviewed_at = ? WHERE id = ?',
        [action === 'approve' ? 'approved' : 'denied', req.user.name, now, req.params.id]);

      if (action === 'approve') {
        run('UPDATE staff SET pto_balance = pto_balance - ? WHERE id = ?', [reqRow.hours, reqRow.staff_id]);
      }
      const staff = get('SELECT * FROM staff WHERE id = ?', [reqRow.staff_id]);
      writeAuditLog(
        action === 'approve' ? 'LEAVE_APPROVED' : 'LEAVE_DENIED',
        `${req.user.name} ${action === 'approve' ? 'approved' : 'denied'} ${reqRow.hours}h ${reqRow.type} for ${staff ? staff.first+' '+staff.last : reqRow.staff_id}`,
        req.user
      );
      persistDB();
      res.json({ ok: true });
    } catch(e) { res.status(500).json({ error: e.message }); }
  });

  const ISO_DATE_RE_CLOCK = /^\d{4}-\d{2}-\d{2}$/;
  // Accepts HH:MM or HH:MM:SS. Employee self-service clock in/out sends
  // seconds (see the fix note below); admin-entered times via the
  // hour/minute/AM-PM dropdowns don't have a seconds control, so HH:MM
  // alone is still valid there.
  const TIME_RE_CLOCK = /^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/;

  // Normalizes to HH:MM:SS so computeClockHours always compares consistent
  // precision regardless of which caller supplied seconds.
  function normalizeClockTime(t) { return t.length === 5 ? t + ':00' : t; }

  // True elapsed hours between two local date+time pairs — handles same-day,
  // overnight, and (if someone forgets to clock out for a long stretch) any
  // gap at all, rather than assuming a simple "add 24h if end looks earlier"
  // shortcut. An absurd gap naturally produces an absurd hours value, which
  // validateShifts() will then correctly reject rather than silently
  // creating a bogus multi-day "shift".
  //
  // FIX: this used to compare at minute precision only. Clocking in and out
  // within the same clock minute (extremely easy to do by accident — a
  // mis-click, or someone testing the buttons) computed to exactly 0 hours,
  // which was then rejected as "clock-out must be after clock-in" — leaving
  // the person stuck with no way to clock out until the minute ticked over,
  // and stuck again if it happened again. Now compares at second precision,
  // so two genuinely distinct actions (even a few seconds apart) always
  // produce a real, positive duration.
  function computeClockHours(inDate, inTime, outDate, outTime) {
    const inMs = new Date(`${inDate}T${normalizeClockTime(inTime)}`).getTime();
    const outMs = new Date(`${outDate}T${normalizeClockTime(outTime)}`).getTime();
    return (outMs - inMs) / 3600000;
  }

  // List clock entries — admin/supervisor see everyone's, an employee sees
  // only their own (though employees normally get this via the scoped
  // /api/db/load response already; this endpoint exists for the Approvals
  // page's live view without needing a full reload).
  app.get('/api/clock-entries', requireAuth, (req, res) => {
    try {
      const isStaffAction = hasPermission(req.user, 'approvals_review_clock');
      const rows = isStaffAction
        ? all('SELECT * FROM clock_entries ORDER BY created_at DESC')
        : all('SELECT * FROM clock_entries WHERE staff_id = ? ORDER BY created_at DESC', [req.user.staffId || '__none__']);
      res.json({ clockEntries: rows.map(r => ({
        id: r.id, staffId: r.staff_id, location: r.location,
        clockInDate: r.clock_in_date, clockInTime: r.clock_in_time,
        clockOutDate: r.clock_out_date || null, clockOutTime: r.clock_out_time || null,
        status: r.status, notes: r.notes, reviewedBy: r.reviewed_by, reviewedAt: r.reviewed_at,
        shiftId: r.shift_id || null,
        overridden: !!r.overridden, overrideReason: r.override_reason || '', overrideBy: r.override_by || ''
      })) });
    } catch(e) { res.status(500).json({ error: e.message }); }
  });

  // Deliberately its own endpoint, gated by its own permission
  // (clock_locations_view), separate from ordinary clock-entry review
  // access — someone who can approve/deny clock entries does not
  // automatically see where those clock-ins physically came from. Only
  // entries that actually captured a location (best-effort, never
  // required) appear here; there is nothing to see for anyone who didn't
  // grant their browser location access.
  app.get('/api/clock-locations', requireAuth, (req, res) => {
    if (!hasPermission(req.user, 'clock_locations_view')) {
      return res.status(403).json({ error: 'Not authorized to view clock-in/out locations' });
    }
    try {
      const rows = all(`SELECT * FROM clock_entries
                         WHERE clock_in_lat IS NOT NULL OR clock_out_lat IS NOT NULL
                         ORDER BY created_at DESC LIMIT 500`);
      res.json({ entries: rows.map(r => ({
        id: r.id, staffId: r.staff_id, location: r.location, status: r.status,
        clockInDate: r.clock_in_date, clockInTime: r.clock_in_time,
        clockOutDate: r.clock_out_date || null, clockOutTime: r.clock_out_time || null,
        clockInLat: r.clock_in_lat, clockInLng: r.clock_in_lng, clockInAccuracy: r.clock_in_accuracy,
        clockOutLat: r.clock_out_lat, clockOutLng: r.clock_out_lng, clockOutAccuracy: r.clock_out_accuracy
      })) });
    } catch(e) { res.status(500).json({ error: e.message }); }
  });

  function checkLocationCapacity(locationName) {
    const loc = get('SELECT max_staff FROM locations WHERE name = ?', [locationName]);
    const maxStaff = loc ? (loc.max_staff || 0) : 0;
    const occupancy = get(`SELECT COUNT(*) as c FROM clock_entries WHERE location = ? AND status = 'open'`, [locationName]).c;
    return { maxStaff, occupancy, atCapacity: maxStaff > 0 && occupancy >= maxStaff };
  }

  // Returns [lat, lng, accuracy] as numbers if the payload includes valid
  // coordinates, or [null, null, null] otherwise. Used for admin-driven
  // paths (admin-in/admin-out) where GPS enforcement doesn't make sense —
  // the admin doing the override obviously isn't physically at the house.
  function extractGeoOrNull(body) {
    const lat = Number(body && body.lat);
    const lng = Number(body && body.lng);
    const accuracy = Number(body && body.accuracy);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return [null, null, null];
    }
    return [lat, lng, Number.isFinite(accuracy) && accuracy >= 0 ? accuracy : null];
  }

  // Same validation, but returns null on anything invalid/missing instead
  // of [null,null,null] — used by the actual self-service clock in/out
  // endpoints, where GPS is a hard requirement, not best-effort. The client
  // already blocks the action before ever making this request; this is the
  // real enforcement, since a client-side check alone can be bypassed by
  // anyone calling the API directly.
  function requireValidGeo(body) {
    const [lat, lng, accuracy] = extractGeoOrNull(body);
    if (lat === null) return null;
    return [lat, lng, accuracy];
  }

  app.post('/api/clock/in', requireAuth, writeLimiter, (req, res) => {
    try {
      if (!req.user.staffId) return res.status(400).json({ error: 'No staff record linked to this account' });
      const { location, date, time } = req.body || {};
      if (!ISO_DATE_RE_CLOCK.test(date)) return res.status(400).json({ error: 'Invalid date' });
      if (!TIME_RE_CLOCK.test(time)) return res.status(400).json({ error: 'Invalid time' });
      const safeLocation = typeof location === 'string' ? location.slice(0, 100) : '';
      if (!get('SELECT id FROM locations WHERE name = ?', [safeLocation])) {
        return res.status(400).json({ error: 'Unknown location' });
      }
      const geo = requireValidGeo(req.body);
      if (!geo) return res.status(400).json({ error: 'A valid GPS location is required to clock in. Please enable location services and try again.' });
      const [lat, lng, accuracy] = geo;

      // The staffing cap and the "no double clock-in" rule both live inside
      // the WHERE clause of the INSERT itself, not a separate check beforehand.
      // This isn't "check, then insert" — it's one atomic SQL statement, so
      // there's no gap in between for two near-simultaneous requests to both
      // slip through and over-fill the same house. This holds regardless of
      // Node's single-threaded execution model or any future refactor that
      // might add an `await` between a check and an insert — the database
      // itself is the single source of truth for whether the row goes in.
      const id = 'CE' + Date.now() + Math.random().toString(36).slice(2,6);
      const result = run(
        `INSERT INTO clock_entries (id,staff_id,location,clock_in_date,clock_in_time,status,created_at,clock_in_lat,clock_in_lng,clock_in_accuracy)
         SELECT ?,?,?,?,?,'open',?,?,?,?
         WHERE NOT EXISTS (SELECT 1 FROM clock_entries WHERE staff_id = ? AND status = 'open')
           AND (
             COALESCE((SELECT max_staff FROM locations WHERE name = ?), 0) = 0
             OR (SELECT COUNT(*) FROM clock_entries WHERE location = ? AND status = 'open')
                < (SELECT max_staff FROM locations WHERE name = ?)
           )`,
        [id, req.user.staffId, safeLocation, date, time, new Date().toISOString(), lat, lng, accuracy,
         req.user.staffId, safeLocation, safeLocation, safeLocation]
      );

      if (result.changes === 0) {
        // The atomic insert didn't happen — figure out which of the two
        // guards actually blocked it, purely to give a clear error message.
        // This read happens AFTER the fact and doesn't affect correctness;
        // the real decision was already made atomically above.
        const stillOpen = get(`SELECT id FROM clock_entries WHERE staff_id = ? AND status = 'open'`, [req.user.staffId]);
        if (stillOpen) return res.status(400).json({ error: 'Already clocked in — clock out first' });
        const capacity = checkLocationCapacity(safeLocation);
        return res.status(400).json({ error: `${safeLocation} is at its staffing limit (${capacity.occupancy}/${capacity.maxStaff}) — ask a supervisor to override if this is intentional`, atCapacity: true });
      }

      writeAuditLog('CLOCK_IN', `${req.user.name} clocked in at ${time} on ${date}${safeLocation ? ' — ' + safeLocation : ''}`, req.user);
      persistDB();
      res.json({ ok: true, id });
    } catch(e) { res.status(500).json({ error: e.message }); }
  });

  app.post('/api/clock/out', requireAuth, writeLimiter, (req, res) => {
    try {
      if (!req.user.staffId) return res.status(400).json({ error: 'No staff record linked to this account' });
      const { date, time, notes } = req.body || {};
      if (!ISO_DATE_RE_CLOCK.test(date)) return res.status(400).json({ error: 'Invalid date' });
      if (!TIME_RE_CLOCK.test(time)) return res.status(400).json({ error: 'Invalid time' });
      const safeNotes = typeof notes === 'string' ? notes.slice(0, 500) : '';

      const openEntry = get(`SELECT * FROM clock_entries WHERE staff_id = ? AND status = 'open'`, [req.user.staffId]);
      if (!openEntry) return res.status(400).json({ error: 'You are not currently clocked in' });

      const hours = computeClockHours(openEntry.clock_in_date, openEntry.clock_in_time, date, time);
      if (!Number.isFinite(hours) || hours <= 0) {
        return res.status(400).json({ error: 'Clock-out time must be after your clock-in time. If you clocked in by mistake, use "Cancel Clock-In" instead of clocking out.' });
      }
      const geoOut = requireValidGeo(req.body);
      if (!geoOut) return res.status(400).json({ error: 'A valid GPS location is required to clock out. Please enable location services and try again.' });
      const [lat, lng, accuracy] = geoOut;

      run(`UPDATE clock_entries SET clock_out_date = ?, clock_out_time = ?, notes = ?, status = 'pending', clock_out_lat = ?, clock_out_lng = ?, clock_out_accuracy = ? WHERE id = ?`,
        [date, time, safeNotes, lat, lng, accuracy, openEntry.id]);
      writeAuditLog('CLOCK_OUT', `${req.user.name} clocked out at ${time} on ${date} (${hours.toFixed(2)}h) — awaiting approval`, req.user);
      persistDB();
      res.json({ ok: true, hours: Math.round(hours * 100) / 100 });
    } catch(e) { res.status(500).json({ error: e.message }); }
  });

  // Self-service undo for a clock-in that should never have happened — only
  // while it's still open. Deletes the row entirely rather than creating a
  // 0-hour shift record, since there's genuinely nothing to review here: it
  // never should have existed in the first place. Once someone has clocked
  // out of an entry it's a real record for an admin to review/reject, not
  // something the employee can silently erase.
  app.post('/api/clock/cancel', requireAuth, writeLimiter, (req, res) => {
    try {
      if (!req.user.staffId) return res.status(400).json({ error: 'No staff record linked to this account' });
      const openEntry = get(`SELECT * FROM clock_entries WHERE staff_id = ? AND status = 'open'`, [req.user.staffId]);
      if (!openEntry) return res.status(400).json({ error: 'You are not currently clocked in' });
      run('DELETE FROM clock_entries WHERE id = ?', [openEntry.id]);
      writeAuditLog('CLOCK_IN_CANCELLED', `${req.user.name} cancelled an accidental clock-in at ${openEntry.location} (${openEntry.clock_in_time} on ${openEntry.clock_in_date})`, req.user);
      persistDB();
      res.json({ ok: true });
    } catch(e) { res.status(500).json({ error: e.message }); }
  });

  // Meal breaks are unpaid (subtracted from the shift's hours once the clock
  // entry is approved); rest breaks are logged but stay paid, matching how
  // most jurisdictions actually treat the two differently. Only makes sense
  // while genuinely clocked in — you can't take a break from a shift that
  // hasn't started, and only one break can be open at a time per person.
  app.post('/api/clock/break/start', requireAuth, writeLimiter, (req, res) => {
    try {
      if (!req.user.staffId) return res.status(400).json({ error: 'No staff record linked to this account' });
      const { breakType, date, time } = req.body || {};
      const safeBreakType = ['meal','rest'].includes(breakType) ? breakType : 'meal';
      if (!ISO_DATE_RE_CLOCK.test(date)) return res.status(400).json({ error: 'Invalid date' });
      if (!TIME_RE_CLOCK.test(time)) return res.status(400).json({ error: 'Invalid time' });

      const openEntry = get(`SELECT * FROM clock_entries WHERE staff_id = ? AND status = 'open'`, [req.user.staffId]);
      if (!openEntry) return res.status(400).json({ error: 'You are not currently clocked in' });
      const openBreak = get(`SELECT id FROM clock_breaks WHERE clock_entry_id = ? AND end_time = ''`, [openEntry.id]);
      if (openBreak) return res.status(400).json({ error: 'You already have a break in progress' });

      const id = 'BRK' + Date.now() + Math.random().toString(36).slice(2,6);
      run('INSERT INTO clock_breaks (id,clock_entry_id,break_type,start_date,start_time,created_at) VALUES (?,?,?,?,?,?)',
        [id, openEntry.id, safeBreakType, date, time, new Date().toISOString()]);
      writeAuditLog('BREAK_STARTED', `${req.user.name} started a ${safeBreakType} break at ${time}`, req.user);
      persistDB();
      res.json({ ok: true, id, breakType: safeBreakType });
    } catch(e) { res.status(500).json({ error: e.message }); }
  });

  app.post('/api/clock/break/end', requireAuth, writeLimiter, (req, res) => {
    try {
      if (!req.user.staffId) return res.status(400).json({ error: 'No staff record linked to this account' });
      const { date, time } = req.body || {};
      if (!ISO_DATE_RE_CLOCK.test(date)) return res.status(400).json({ error: 'Invalid date' });
      if (!TIME_RE_CLOCK.test(time)) return res.status(400).json({ error: 'Invalid time' });

      const openEntry = get(`SELECT * FROM clock_entries WHERE staff_id = ? AND status = 'open'`, [req.user.staffId]);
      if (!openEntry) return res.status(400).json({ error: 'You are not currently clocked in' });
      const openBreak = get(`SELECT * FROM clock_breaks WHERE clock_entry_id = ? AND end_time = ''`, [openEntry.id]);
      if (!openBreak) return res.status(400).json({ error: 'You do not have a break in progress' });

      const hours = computeClockHours(openBreak.start_date, openBreak.start_time, date, time);
      if (!Number.isFinite(hours) || hours <= 0) {
        return res.status(400).json({ error: 'Break end time must be after it started' });
      }
      run('UPDATE clock_breaks SET end_date = ?, end_time = ? WHERE id = ?', [date, time, openBreak.id]);
      writeAuditLog('BREAK_ENDED', `${req.user.name} ended a ${openBreak.break_type} break at ${time} (${hours.toFixed(2)}h)`, req.user);
      persistDB();
      res.json({ ok: true, hours: Math.round(hours * 100) / 100, breakType: openBreak.break_type });
    } catch(e) { res.status(500).json({ error: e.message }); }
  });

  // Rejecting a shift never deletes it — it stays fully visible to the
  // employee, with the reason, and is excluded from payroll (computeShiftsWithOT
  // filters shiftStatus !== 'active' out before any hours/pay math runs).
  // This is deliberately different from Delete, which is for a shift that
  // genuinely never should have existed at all (duplicate, wrong person).
  app.post('/api/shifts/:id/reject', requireAuth, writeLimiter, (req, res) => {
    if (!hasPermission(req.user, 'approvals_review_shifts')) {
      return res.status(403).json({ error: 'Not authorized to reject shifts' });
    }
    try {
      const shift = get('SELECT * FROM shifts WHERE id = ?', [req.params.id]);
      if (!shift) return res.status(404).json({ error: 'Shift not found' });
      const { reason } = req.body || {};
      const trimmedReason = typeof reason === 'string' ? reason.trim() : '';
      if (trimmedReason.length < 3) return res.status(400).json({ error: 'A reason (at least 3 characters) is required to reject a shift' });

      const staff = get('SELECT * FROM staff WHERE id = ?', [shift.staff_id]);
      run(`UPDATE shifts SET shift_status = 'rejected', rejected_reason = ?, rejected_by = ?, rejected_at = ? WHERE id = ?`,
        [trimmedReason.slice(0,500), req.user.name, new Date().toLocaleString(), req.params.id]);
      writeAuditLog('SHIFT_REJECTED', `${req.user.name} rejected a ${shift.hours}h shift for ${staff ? staff.first+' '+staff.last : shift.staff_id} on ${shift.date} \u2014 ${trimmedReason.slice(0,500)}`, req.user);
      persistDB();
      res.json({ ok: true });
    } catch(e) { res.status(500).json({ error: e.message }); }
  });

  app.post('/api/shifts/:id/restore', requireAuth, writeLimiter, (req, res) => {
    if (!hasPermission(req.user, 'approvals_review_shifts')) {
      return res.status(403).json({ error: 'Not authorized to restore shifts' });
    }
    try {
      const shift = get('SELECT * FROM shifts WHERE id = ?', [req.params.id]);
      if (!shift) return res.status(404).json({ error: 'Shift not found' });
      const staff = get('SELECT * FROM staff WHERE id = ?', [shift.staff_id]);
      run(`UPDATE shifts SET shift_status = 'active', rejected_reason = '', rejected_by = '', rejected_at = '' WHERE id = ?`, [req.params.id]);
      writeAuditLog('SHIFT_RESTORED', `${req.user.name} restored a previously-rejected shift for ${staff ? staff.first+' '+staff.last : shift.staff_id} on ${shift.date}`, req.user);
      persistDB();
      res.json({ ok: true });
    } catch(e) { res.status(500).json({ error: e.message }); }
  });

  // Live occupancy per location — how many people currently have an open
  // clock-in there right now, against each location's cap. Feeds the
  // override panel's occupancy hint on the Approvals page.
  // Any authenticated user can see this — it's aggregate counts only, never
  // staff identities, so there's no privacy concern in letting an employee
  // see "2/3 clocked in" before picking a house, the same way the admin
  // override panel already shows it.
  app.get('/api/locations/occupancy', requireAuth, (req, res) => {
    try {
      const locs = all('SELECT name, max_staff FROM locations');
      const occupancy = locs.map(l => {
        const c = checkLocationCapacity(l.name);
        return { location: l.name, maxStaff: c.maxStaff, occupancy: c.occupancy, atCapacity: c.atCapacity };
      });
      res.json({ occupancy });
    } catch(e) { res.status(500).json({ error: e.message }); }
  });

  // Admin/supervisor clocking a staff member in directly — the one path
  // that's allowed to bypass a house's staffing cap, and only with an
  // explicit, required, audited reason. Still blocks a genuine double
  // clock-in (someone already has an open entry) — capacity override and
  // "prevent two open entries for the same person" are different concerns,
  // and this only relaxes the first one.
  app.post('/api/clock/admin-in', requireAuth, writeLimiter, (req, res) => {
    if (!hasPermission(req.user, 'clock_override')) {
      return res.status(403).json({ error: 'Not authorized to clock someone in directly' });
    }
    try {
      const { staffId, location, date, time, reason } = req.body || {};
      if (!staffId || !get('SELECT id FROM staff WHERE id = ?', [staffId])) {
        return res.status(400).json({ error: 'Unknown staff member' });
      }
      if (!ISO_DATE_RE_CLOCK.test(date)) return res.status(400).json({ error: 'Invalid date' });
      if (!TIME_RE_CLOCK.test(time)) return res.status(400).json({ error: 'Invalid time' });
      const safeLocation = typeof location === 'string' ? location.slice(0, 100) : '';
      const trimmedReason = typeof reason === 'string' ? reason.trim() : '';
      if (trimmedReason.length < 3) return res.status(400).json({ error: 'A reason (at least 3 characters) is required to override' });

      const existingOpen = get(`SELECT id FROM clock_entries WHERE staff_id = ? AND status = 'open'`, [staffId]);
      if (existingOpen) return res.status(400).json({ error: 'This staff member is already clocked in' });

      const staff = get('SELECT * FROM staff WHERE id = ?', [staffId]);
      const id = 'CE' + Date.now() + Math.random().toString(36).slice(2,6);
      run(`INSERT INTO clock_entries (id,staff_id,location,clock_in_date,clock_in_time,status,created_at,overridden,override_reason,override_by)
           VALUES (?,?,?,?,?,'open',?,1,?,?)`,
        [id, staffId, safeLocation, date, time, new Date().toISOString(), trimmedReason.slice(0,300), req.user.name]);
      writeAuditLog('CLOCK_IN_OVERRIDE',
        `${req.user.name} clocked in ${staff.first} ${staff.last} at ${safeLocation} past capacity \u2014 reason: ${trimmedReason.slice(0,300)}`,
        req.user);
      persistDB();
      res.json({ ok: true, id });
    } catch(e) { res.status(500).json({ error: e.message }); }
  });

  app.post('/api/clock/admin-out', requireAuth, writeLimiter, (req, res) => {
    if (!hasPermission(req.user, 'clock_override')) {
      return res.status(403).json({ error: 'Not authorized to clock someone out directly' });
    }
    try {
      const { staffId, date, time, reason } = req.body || {};
      if (!staffId || !get('SELECT id FROM staff WHERE id = ?', [staffId])) {
        return res.status(400).json({ error: 'Unknown staff member' });
      }
      if (!ISO_DATE_RE_CLOCK.test(date)) return res.status(400).json({ error: 'Invalid date' });
      if (!TIME_RE_CLOCK.test(time)) return res.status(400).json({ error: 'Invalid time' });
      const trimmedReason = typeof reason === 'string' ? reason.trim() : '';
      if (trimmedReason.length < 3) return res.status(400).json({ error: 'A reason (at least 3 characters) is required — e.g. "forgot to clock out, confirmed with employee"' });

      const openEntry = get(`SELECT * FROM clock_entries WHERE staff_id = ? AND status = 'open'`, [staffId]);
      if (!openEntry) return res.status(400).json({ error: 'This staff member is not currently clocked in' });

      const hours = computeClockHours(openEntry.clock_in_date, openEntry.clock_in_time, date, time);
      if (!Number.isFinite(hours) || hours <= 0) {
        return res.status(400).json({ error: 'Clock-out time must be after the clock-in time (' + openEntry.clock_in_date + ' ' + openEntry.clock_in_time + ')' });
      }

      const staff = get('SELECT * FROM staff WHERE id = ?', [staffId]);
      run(`UPDATE clock_entries SET clock_out_date = ?, clock_out_time = ?, status = 'pending', overridden = 1, override_reason = ?, override_by = ? WHERE id = ?`,
        [date, time, trimmedReason.slice(0,300), req.user.name, openEntry.id]);
      writeAuditLog('CLOCK_OUT_OVERRIDE',
        `${req.user.name} closed out ${staff.first} ${staff.last}'s open clock-in at ${time} on ${date} (${hours.toFixed(2)}h) \u2014 reason: ${trimmedReason.slice(0,300)}`,
        req.user);
      persistDB();
      res.json({ ok: true, hours: Math.round(hours * 100) / 100 });
    } catch(e) { res.status(500).json({ error: e.message }); }
  });

  app.post('/api/clock-entries/:id/review', requireAuth, writeLimiter, (req, res) => {
    if (!hasPermission(req.user, 'approvals_review_clock')) {
      return res.status(403).json({ error: 'Not authorized to review clock entries' });
    }
    try {
      const { action, location } = req.body || {};
      if (action !== 'approve' && action !== 'deny') return res.status(400).json({ error: 'Invalid action' });
      const entry = get('SELECT * FROM clock_entries WHERE id = ?', [req.params.id]);
      if (!entry) return res.status(404).json({ error: 'Clock entry not found' });
      if (entry.status !== 'pending') return res.status(400).json({ error: 'This entry has already been reviewed, or is still open' });

      const now = new Date().toLocaleString();
      const staff = get('SELECT * FROM staff WHERE id = ?', [entry.staff_id]);

      if (action === 'deny') {
        run(`UPDATE clock_entries SET status = 'denied', reviewed_by = ?, reviewed_at = ? WHERE id = ?`,
          [req.user.name, now, entry.id]);
        writeAuditLog('CLOCK_DENIED', `${req.user.name} denied a clock entry for ${staff ? staff.first+' '+staff.last : entry.staff_id}`, req.user);
        persistDB();
        return res.json({ ok: true });
      }

      // Approve: build a real shift and validate it exactly like any other
      // shift entry — a clock entry is just a different way of arriving at
      // the same SHIFTS row, so it gets the same scrutiny before it can
      // affect payroll.
      const finalLocation = (typeof location === 'string' && location.trim()) ? location.trim() : (entry.location || (staff ? staff.loc : ''));
      const rawHours = computeClockHours(entry.clock_in_date, entry.clock_in_time, entry.clock_out_date, entry.clock_out_time);
      // Meal breaks are unpaid time and come out of the shift's paid hours;
      // rest breaks are logged but stay paid, so they're deliberately not
      // subtracted here. Only completed breaks (both a start and an end)
      // count — an accidentally-still-open break is neither counted as
      // worked nor deducted, since there's no real end time to measure.
      const mealBreakMinutes = all(
        `SELECT start_date, start_time, end_date, end_time FROM clock_breaks WHERE clock_entry_id = ? AND break_type = 'meal' AND end_time != ''`,
        [entry.id]
      ).reduce((total, b) => total + computeClockHours(b.start_date, b.start_time, b.end_date, b.end_time) * 60, 0);
      const hours = Math.max(0, rawHours - mealBreakMinutes / 60);
      const shiftId = 'SH' + Date.now() + Math.random().toString(36).slice(2,6);
      // Shifts always use HH:MM (no seconds) everywhere else in the app —
      // the extra precision only matters for clock_entries' own same-minute
      // validation, not for the resulting payroll record.
      const newShift = { id: shiftId, staff: entry.staff_id, date: entry.clock_in_date,
                          start: entry.clock_in_time.slice(0,5), end: entry.clock_out_time.slice(0,5),
                          location: finalLocation, hours: Math.round(hours * 100) / 100 };
      const shiftSource = entry.overridden ? 'clock_in_override' : 'clock_in';

      const staffIds = new Set(all('SELECT id FROM staff').map(s => s.id));
      const shiftError = validateShifts([newShift], staffIds);
      if (shiftError) return res.status(400).json({ error: `Cannot approve — ${shiftError}` });

      // Duplicate guard: if the same person already has a (not rejected)
      // shift at this time — for example someone also typed it in from the
      // time log sheet — approving would count the hours twice. Real clock
      // times are compared across midnight (the day before and after too).
      const absOf = (date, start, end) => {
        const [y, m, d] = String(date).split('-').map(Number);
        const toMin = t => { const [h, mi] = String(t).slice(0, 5).split(':').map(Number); return h * 60 + mi; };
        const s0 = Math.round(Date.UTC(y, m - 1, d) / 86400000) * 1440 + toMin(start);
        return { s: s0, e: s0 + (((toMin(end) - toMin(start) + 1440) % 1440) || 1440) };
      };
      const mine = absOf(newShift.date, newShift.start, newShift.end);
      const dayShift = (iso, k) => { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + k)).toISOString().slice(0, 10); };
      const clash = all(`SELECT date, time_in, time_out, loc FROM shifts WHERE staff_id = ? AND date BETWEEN ? AND ? AND COALESCE(shift_status,'active') != 'rejected'`,
        [newShift.staff, dayShift(newShift.date, -1), dayShift(newShift.date, 1)])
        .find(r => { if (!r.time_in || !r.time_out) return false; const o = absOf(r.date, r.time_in, r.time_out); return mine.s < o.e && o.s < mine.e; });
      if (clash) return res.status(409).json({ error: `Cannot approve — ${staff ? staff.first + ' ' + staff.last : entry.staff_id} already has a shift at this time (${clash.date} ${clash.time_in}–${clash.time_out} at ${clash.loc}). Approving would count the hours twice. Deny this clock entry, or fix the existing shift first.` });

      run(`INSERT INTO shifts (id,staff_id,date,time_in,time_out,loc,hours,reg_hours,ot_hours,approved,period_start,period_end,extra_data,source)
           VALUES (?,?,?,?,?,?,?,0,0,1,'','','{}',?)`,
        [newShift.id, newShift.staff, newShift.date, newShift.start, newShift.end, newShift.location, newShift.hours, shiftSource]);

      run(`UPDATE clock_entries SET status = 'approved', reviewed_by = ?, reviewed_at = ?, shift_id = ? WHERE id = ?`,
        [req.user.name, now, shiftId, entry.id]);
      writeAuditLog('CLOCK_APPROVED', `${req.user.name} approved a ${newShift.hours}h clock entry for ${staff ? staff.first+' '+staff.last : entry.staff_id} \u2014 added to timesheet`, req.user);
      persistDB();
      res.json({ ok: true, shiftId });
    } catch(e) { res.status(500).json({ error: e.message }); }
  });

  // Manual PTO balance adjustment — admin only. For granting an annual
  // allotment or correcting a mistake. Writes directly to the database (same
  // pattern as leave-request review) so it's never at risk of being reverted
  // by a stale bulk save, and always leaves an audit trail entry.
  app.post('/api/staff/:id/pto-adjust', requireAuth, requirePermission('staff_pto_adjust'), writeLimiter, (req, res) => {
    try {
      const delta = Number(req.body && req.body.delta);
      const reason = typeof (req.body && req.body.reason) === 'string' ? req.body.reason.slice(0, 300) : '';
      if (!Number.isFinite(delta) || delta === 0 || Math.abs(delta) > 2000) {
        return res.status(400).json({ error: 'Adjustment must be a non-zero number (2000 hours or fewer in magnitude)' });
      }
      const staff = get('SELECT * FROM staff WHERE id = ?', [req.params.id]);
      if (!staff) return res.status(404).json({ error: 'Staff record not found' });

      run('UPDATE staff SET pto_balance = pto_balance + ? WHERE id = ?', [delta, req.params.id]);
      const updated = get('SELECT pto_balance FROM staff WHERE id = ?', [req.params.id]);
      writeAuditLog(
        'PTO_ADJUSTED',
        `${req.user.name} adjusted PTO balance for ${staff.first} ${staff.last} by ${delta > 0 ? '+' : ''}${delta}h${reason ? ` (${reason})` : ''}`,
        req.user
      );
      persistDB();
      res.json({ ok: true, newBalance: updated.pto_balance });
    } catch(e) { res.status(500).json({ error: e.message }); }
  });

  // Walks the entire audit log hash chain and confirms every entry's stored
  // hash matches what it should be, given its content and the entry before
  // it. Any mismatch — an edited detail, a deleted entry, a reordered one —
  // is detected here, pinpointing exactly where the chain breaks, rather
  // than just trusting that append-only merging was never bypassed.
  app.get('/api/audit-log/verify', requireAuth, requirePermission('audit_verify'), writeLimiter, (req, res) => {
    try {
      const entries = all('SELECT id,type,detail,by,by_role AS byRole,at,ts,hash FROM audit_log ORDER BY ts ASC');
      let prevHash = AUDIT_CHAIN_GENESIS;
      let brokenAt = null;
      for (const e of entries) {
        const expectedHash = computeEntryHash(prevHash, e);
        if (expectedHash !== e.hash) { brokenAt = e; break; }
        prevHash = e.hash;
      }
      res.json({
        ok: true,
        totalEntries: entries.length,
        intact: brokenAt === null,
        brokenAt: brokenAt ? { id: brokenAt.id, type: brokenAt.type, at: brokenAt.at } : null
      });
    } catch(e) { res.status(500).json({ error: e.message }); }
  });

  app.get('/api/backups', requireAuth, requireAdmin, (req, res) => {
    try { res.json({ backups: listBackups(), retention: BACKUP_RETENTION }); }
    catch(e) { res.status(500).json({ error: e.message }); }
  });

  app.post('/api/backups', requireAuth, requirePermission('data_backup'), writeLimiter, (req, res) => {
    try {
      const filename = createBackup('manual');
      res.json({ ok: true, filename });
    } catch(e) { res.status(500).json({ error: e.message }); }
  });

  app.get('/api/backups/:filename', requireAuth, requireAdmin, (req, res) => {
    const filename = req.params.filename;
    // Only allow filenames we actually generated ourselves — never accept a
    // path from the client verbatim for a filesystem read.
    if (!/^aso_ot_(auto|manual)_[\w-]+\.db$/.test(filename)) {
      return res.status(400).json({ error: 'Invalid backup filename' });
    }
    const filePath = path.join(BACKUP_DIR, filename);
    if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'Backup not found' });
    res.download(filePath, filename);
  });

  app.get('/api/health', (req, res) => res.json({ ok: true }));

  // Catch-all error handler — must be registered after every route. Anything
  // that throws synchronously in a route handler and wasn't already caught by
  // its own try/catch lands here instead of crashing the whole process.
  app.use((err, req, res, next) => {
    console.error('[ASO] Unhandled route error:', err);
    if (res.headersSent) return next(err);
    res.status(500).json({ error: 'Something went wrong on the server. Please try again.' });
  });

  app.listen(PORT, HOST, () => {
    console.log('');
    console.log('  ╔══════════════════════════════════════════╗');
    console.log('  ║   ASO Staff OT System — Server Running  ║');
    console.log(`  ║   http://${HOST}:${PORT}                  ║`);
    console.log('  ╚══════════════════════════════════════════╝');
    console.log('');
    console.log('  Press Ctrl+C to stop the server.\n');
    if (process.platform === 'win32' && !process.env.PORT) {
      const { exec } = require('child_process');
      exec('start http://localhost:8420');
    }
  });

  process.on('SIGINT', () => {
    console.log('\n[ASO] Saving and stopping...');
    persistDB();
    db.close();
    process.exit(0);
  });
}

main().catch(err => {
  console.error('[ASO] Fatal error:', err);
  process.exit(1);
});
