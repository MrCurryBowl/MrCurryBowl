const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

const DEFAULT_DB_PATH = path.join(__dirname, '..', 'data', 'audit.db');

function createDb(dbPath = DEFAULT_DB_PATH) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new Database(dbPath);
  if (dbPath !== ':memory:') {
    db.pragma('journal_mode = WAL');
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS audit_findings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id TEXT NOT NULL,
      tool_name TEXT NOT NULL,
      source TEXT NOT NULL,
      detected_at TEXT NOT NULL,
      reviewed INTEGER NOT NULL DEFAULT 0
    )
  `);

  return db;
}

function insertFinding(db, { companyId, toolName, source, detectedAt }) {
  const stmt = db.prepare(`
    INSERT INTO audit_findings (company_id, tool_name, source, detected_at, reviewed)
    VALUES (@companyId, @toolName, @source, @detectedAt, 0)
  `);
  const info = stmt.run({ companyId, toolName, source, detectedAt });
  return {
    id: info.lastInsertRowid,
    companyId,
    toolName,
    source,
    detectedAt,
    reviewed: false,
  };
}

module.exports = { createDb, insertFinding, DEFAULT_DB_PATH };
