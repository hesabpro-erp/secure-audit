import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(__dirname, '..');
const DB_DIR = path.join(ROOT, 'data');
export const DB_PATH = process.env.SA_DB || path.join(DB_DIR, 'secureaudit.db');

fs.mkdirSync(DB_DIR, { recursive: true });
export const db = new DatabaseSync(DB_PATH);
try {
  db.exec('PRAGMA journal_mode = WAL;');
} catch {
  // WAL keeps two sidecar files; on a volume that lost them (unclean restart) the
  // pragma fails and the app would not boot at all. Fall back to the plain journal.
  db.exec('PRAGMA journal_mode = DELETE;');
}
db.exec('PRAGMA foreign_keys = ON;');

export const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL, role TEXT NOT NULL CHECK (role IN ('admin','agent','client')),
  job_title TEXT NOT NULL, phone TEXT NOT NULL DEFAULT '', photo TEXT NOT NULL DEFAULT '',
  analyst_id INTEGER, client_id INTEGER
);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS analysts (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL,
  role TEXT NOT NULL, team TEXT NOT NULL, photo TEXT NOT NULL, hired_at TEXT NOT NULL,
  capacity INTEGER NOT NULL, status TEXT NOT NULL,
  CHECK (status IN ('an:available','an:leave'))
);
CREATE TABLE IF NOT EXISTS assets (
  id INTEGER PRIMARY KEY, code TEXT NOT NULL UNIQUE, name TEXT NOT NULL, kind TEXT NOT NULL,
  env TEXT NOT NULL, owner TEXT NOT NULL, criticality TEXT NOT NULL, status TEXT NOT NULL,
  ip TEXT NOT NULL, photo TEXT NOT NULL DEFAULT '', added_at TEXT NOT NULL,
  CHECK (env IN ('env:prod','env:test','env:dev')),
  CHECK (criticality IN ('crit:critical','crit:high','crit:medium','crit:low')),
  CHECK (status IN ('ast:healthy','ast:review','ast:outdated','ast:exposed'))
);
CREATE TABLE IF NOT EXISTS checks (
  id INTEGER PRIMARY KEY, code TEXT NOT NULL UNIQUE, name TEXT NOT NULL, kind TEXT NOT NULL,
  asset_id INTEGER NOT NULL REFERENCES assets(id), last_run TEXT NOT NULL, duration_min INTEGER NOT NULL,
  findings INTEGER NOT NULL, status TEXT NOT NULL,
  CHECK (status IN ('chk:done','chk:running','chk:failed'))
);
CREATE TABLE IF NOT EXISTS findings (
  id INTEGER PRIMARY KEY, ref TEXT NOT NULL UNIQUE, title TEXT NOT NULL, asset_id INTEGER NOT NULL REFERENCES assets(id),
  severity TEXT NOT NULL, cve TEXT NOT NULL, cvss REAL, discovered_at TEXT NOT NULL,
  status TEXT NOT NULL, owner TEXT NOT NULL,
  CHECK (severity IN ('sev:critical','sev:high','sev:medium','sev:low')),
  CHECK (status IN ('fst:open','fst:fixing','fst:fixed','fst:accepted'))
);
CREATE TABLE IF NOT EXISTS remediation (
  id INTEGER PRIMARY KEY, ref TEXT NOT NULL UNIQUE, finding_id INTEGER NOT NULL REFERENCES findings(id),
  action TEXT NOT NULL, owner TEXT NOT NULL, due_day TEXT NOT NULL, status TEXT NOT NULL, progress INTEGER NOT NULL,
  CHECK (status IN ('rem:fixing','rem:fixed','rem:awaiting'))
);
CREATE TABLE IF NOT EXISTS risks (
  id INTEGER PRIMARY KEY, ref TEXT NOT NULL UNIQUE, title TEXT NOT NULL, likelihood TEXT NOT NULL,
  impact TEXT NOT NULL, score INTEGER NOT NULL, owner TEXT NOT NULL, status TEXT NOT NULL,
  CHECK (likelihood IN ('lvl:low','lvl:medium','lvl:high')),
  CHECK (impact IN ('lvl:low','lvl:medium','lvl:high')),
  CHECK (status IN ('risk:open','risk:fixing','risk:closed'))
);
CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY, ref TEXT NOT NULL UNIQUE, title TEXT NOT NULL, period TEXT NOT NULL,
  findings INTEGER NOT NULL, coverage INTEGER NOT NULL, status TEXT NOT NULL, generated_at TEXT NOT NULL, photo TEXT NOT NULL,
  CHECK (status IN ('rpt:ready','rpt:published'))
);
CREATE TABLE IF NOT EXISTS scan_requests (
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL, note TEXT NOT NULL, created_at TEXT NOT NULL, status TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS integrations (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, kind TEXT NOT NULL, status TEXT NOT NULL, last_sync TEXT NOT NULL, events INTEGER NOT NULL,
  CHECK (status IN ('intg:connected','intg:needs_auth'))
);
`;

export function one(sql, ...params) { return db.prepare(sql).get(...params); }
export function all(sql, ...params) { return db.prepare(sql).all(...params); }
export function run(sql, ...params) { return db.prepare(sql).run(...params); }

export function isSeeded() {
  try {
    const row = one("SELECT name FROM sqlite_master WHERE type='table' AND name='assets'");
    if (!row) return false;
    return one('SELECT count(*) AS n FROM assets').n > 0;
  } catch { return false; }
}
export function createSchema() { db.exec(SCHEMA); }
export function getSetting(key, fallback = '') {
  const row = one('SELECT value FROM settings WHERE key = ?', key);
  return row ? row.value : fallback;
}
export function setSetting(key, value) {
  run('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', key, String(value));
}
