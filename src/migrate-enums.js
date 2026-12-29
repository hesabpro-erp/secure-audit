// One-time migration: enumerated columns that hold Arabic display labels are
// rebuilt to hold codes, with a CHECK constraint naming the codes allowed.
//
// Rules this file keeps, because a half-migrated database is worse than an
// unmigrated one:
//   * one transaction per table, so a table is migrated completely or not at all
//   * the rebuild is built from the table's own declared SQL, quoted identifiers
//     and all, not from a hand-written copy of it
//   * a value that is neither a known label nor a known code stops that table
//     and is reported; nothing is guessed
import { DatabaseSync } from 'node:sqlite';
import { CODES, codeForLabel, codeList } from './codes.js';

export const TARGETS = [
  { table: 'assets', columns: { env: 'env', criticality: 'crit', status: 'ast' } },
  { table: 'findings', columns: { severity: 'sev', status: 'fst' } },
  { table: 'checks', columns: { status: 'chk' } },
  { table: 'remediation', columns: { status: 'rem' } },
  { table: 'risks', columns: { status: 'risk' } },
  { table: 'integrations', columns: { status: 'intg' } },
  { table: 'analysts', columns: { status: 'an' } },
  { table: 'reports', columns: { status: 'rpt' } },
];

const q = (name) => `"${String(name).replace(/"/g, '""')}"`;

function tableSql(db, table) {
  const row = db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = ?").get(table);
  return row && row.sql;
}

function columnDefs(db, table) {
  return db.prepare(`PRAGMA table_info(${q(table)})`).all();
}

function inspect(db, table, column, group) {
  const values = db.prepare(`SELECT DISTINCT ${q(column)} AS v FROM ${q(table)}`).all().map((r) => r.v);
  const unknown = values.filter((v) => v !== null && v !== '' && !codeList(group).includes(v) && !codeForLabel(group, v));
  return { values, unknown };
}

function rebuildSql(sql, table, columns) {
  let out = sql;
  for (const [column, group] of Object.entries(columns)) {
    const allowed = codeList(group).map((c) => `'${c}'`).join(', ');
    const pattern = new RegExp(`((?:"${column}"|\\b${column}\\b)\\s+TEXT\\b[^,]*)`);
    out = out.replace(pattern, (m) => `${m} CHECK (${q(column)} IN (${allowed}))`);
  }
  return out.replace(new RegExp(`CREATE TABLE\\s+(IF NOT EXISTS\\s+)?(?:"${table}"|\\b${table}\\b)`, 'i'), `CREATE TABLE ${q(`${table}__new`)}`);
}

function selectWithCodes(db, table, columns) {
  const names = columnDefs(db, table).map((c) => c.name);
  const exprs = names.map((name) => {
    const group = columns[name];
    if (!group) return q(name);
    const cases = [];
    for (const [key, value] of Object.entries(CODES[group])) {
      cases.push(`WHEN '${value.ar.replace(/'/g, "''")}' THEN '${group}:${key}'`);
      if (value.en !== value.ar) cases.push(`WHEN '${value.en.replace(/'/g, "''")}' THEN '${group}:${key}'`);
    }
    return `CASE ${q(name)} ${cases.join(' ')} ELSE ${q(name)} END`;
  });
  return `INSERT INTO ${q(`${table}__new`)} (${names.map(q).join(', ')}) SELECT ${exprs.join(', ')} FROM ${q(table)}`;
}

export function migrateEnums(db, { dryRun = false, log = console.log } = {}) {
  const report = [];
  for (const { table, columns } of TARGETS) {
    const sql = tableSql(db, table);
    if (!sql) { report.push({ table, status: 'missing' }); continue; }
    const problems = [];
    for (const [column, group] of Object.entries(columns)) {
      const { unknown } = inspect(db, table, column, group);
      if (unknown.length) problems.push({ column, unknown });
    }
    if (problems.length) { report.push({ table, status: 'skipped: unknown values', problems }); continue; }

    const create = rebuildSql(sql, table, columns);
    const insert = selectWithCodes(db, table, columns);
    const before = db.prepare(`SELECT count(*) AS n FROM ${q(table)}`).get().n;
    if (dryRun) { report.push({ table, status: 'would migrate', rows: before }); continue; }

    db.exec('BEGIN');
    try {
      db.exec(`DROP TABLE IF EXISTS ${q(`${table}__new`)}`);
      db.exec(create);
      db.exec(insert);
      const after = db.prepare(`SELECT count(*) AS n FROM ${q(`${table}__new`)}`).get().n;
      if (after !== before) throw new Error(`row count changed ${before} -> ${after}`);
      db.exec(`DROP TABLE ${q(table)}`);
      db.exec(`ALTER TABLE ${q(`${table}__new`)} RENAME TO ${q(table)}`);
      db.exec('COMMIT');
      report.push({ table, status: 'migrated', rows: after });
    } catch (e) {
      db.exec('ROLLBACK');
      report.push({ table, status: 'failed, rolled back', error: String(e.message || e) });
    }
  }
  for (const line of report) log(JSON.stringify(line));
  return report;
}

if (process.argv[1] && process.argv[1].endsWith('migrate-enums.js')) {
  const path = process.argv[2];
  if (!path) { console.error('usage: node src/migrate-enums.js <db-path> [--dry-run]'); process.exit(2); }
  const db = new DatabaseSync(path);
  migrateEnums(db, { dryRun: process.argv.includes('--dry-run') });
  db.close();
}
