// One-time migration: enumerated columns that hold Arabic display labels are
// rebuilt to hold codes, with a table-level CHECK naming the codes allowed.
//
// Rules this file keeps, because a half-migrated database is worse than an
// unmigrated one:
//   * one transaction per table: a table is migrated completely or not at all
//   * the rebuild keeps the table's own declared SQL and appends table-level
//     CHECK constraints, so no column definition is ever re-parsed or re-typed
//   * foreign keys are off for the rebuild and checked before the commit; any
//     row from foreign_key_check aborts the table
//   * a value that is neither a known label nor a known code stops that table
//     and is reported; nothing is guessed
import { DatabaseSync } from 'node:sqlite';
import { CODES, codeForLabel, codeList } from './codes.js';

export const TARGETS = [
  { table: 'assets', columns: { env: 'env', criticality: 'crit', status: 'ast' } },
  { table: 'findings', columns: { severity: 'sev', status: 'fst' } },
  { table: 'checks', columns: { status: 'chk' } },
  { table: 'remediation', columns: { status: 'rem' } },
  { table: 'risks', columns: { likelihood: 'lvl', impact: 'lvl', status: 'risk' } },
  { table: 'integrations', columns: { status: 'intg' } },
  { table: 'analysts', columns: { status: 'an' } },
  { table: 'reports', columns: { status: 'rpt' } },
];

const q = (name) => `"${String(name).replace(/"/g, '""')}"`;

function tableSql(db, table) {
  const row = db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = ?").get(table);
  return row && row.sql;
}

function columnNames(db, table) {
  return db.prepare(`PRAGMA table_info(${q(table)})`).all().map((c) => c.name);
}

function inspect(db, table, column, group) {
  const values = db.prepare(`SELECT DISTINCT ${q(column)} AS v FROM ${q(table)}`).all().map((r) => r.v);
  const unknown = values.filter((v) => v !== null && v !== '' && !codeList(group).includes(v) && !codeForLabel(group, v));
  return { values, unknown };
}

function rebuildSql(sql, table, columns) {
  const close = sql.lastIndexOf(')');
  if (close < 0) throw new Error('cannot read the declared SQL for ' + table);
  const checks = Object.entries(columns)
    .map(([column, group]) => `CHECK (${q(column)} IN (${codeList(group).map((c) => `'${c}'`).join(', ')}))`)
    .join(', ');
  const body = sql
    .slice(0, close)
    .replace(new RegExp(`CREATE TABLE\\s+(IF NOT EXISTS\\s+)?(?:"${table}"|\\b${table}\\b)`, 'i'), `CREATE TABLE ${q(`${table}__new`)}`);
  return `${body}, ${checks})`;
}

function selectWithCodes(db, table, columns) {
  const names = columnNames(db, table);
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

    // already in the new shape: every target column carries a CHECK
    const alreadyDone = Object.keys(columns).every((c) => new RegExp(`CHECK\\s*\\(\\s*"?${c}"?\\s+IN`).test(sql));
    if (alreadyDone) { report.push({ table, status: 'already' }); continue; }

    const problems = [];
    for (const [column, group] of Object.entries(columns)) {
      const { unknown } = inspect(db, table, column, group);
      if (unknown.length) problems.push({ column, unknown });
    }
    if (problems.length) { report.push({ table, status: 'skipped: unknown values', problems }); continue; }

    const before = db.prepare(`SELECT count(*) AS n FROM ${q(table)}`).get().n;
    if (dryRun) { report.push({ table, status: 'would migrate', rows: before }); continue; }

    db.exec('PRAGMA foreign_keys = OFF');
    db.exec('BEGIN');
    try {
      db.exec(`DROP TABLE IF EXISTS ${q(`${table}__new`)}`);
      db.exec(rebuildSql(sql, table, columns));
      db.exec(selectWithCodes(db, table, columns));

      const after = db.prepare(`SELECT count(*) AS n FROM ${q(`${table}__new`)}`).get().n;
      if (after !== before) throw new Error(`row count changed ${before} -> ${after}`);

      for (const [column, group] of Object.entries(columns)) {
        const bad = db.prepare(`SELECT DISTINCT ${q(column)} AS v FROM ${q(`${table}__new`)}`).all()
          .map((r) => r.v).filter((v) => v !== null && v !== '' && !codeList(group).includes(v));
        if (bad.length) throw new Error(`${column} holds ${bad.join(', ')} after the rebuild`);
      }

      db.exec(`DROP TABLE ${q(table)}`);
      db.exec(`ALTER TABLE ${q(`${table}__new`)} RENAME TO ${q(table)}`);

      const fk = db.prepare('PRAGMA foreign_key_check').all();
      if (fk.length) throw new Error(`foreign_key_check reported ${fk.length} row(s)`);

      db.exec('COMMIT');
      report.push({ table, status: 'migrated', rows: after });
    } catch (e) {
      db.exec('ROLLBACK');
      report.push({ table, status: 'failed, rolled back', error: String(e.message || e) });
    } finally {
      db.exec('PRAGMA foreign_keys = ON');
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
