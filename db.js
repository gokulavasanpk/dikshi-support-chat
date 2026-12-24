const fs = require('node:fs');
const path = require('node:path');

const DATABASE_URL = String(process.env.DATABASE_URL || '').trim();
const MSSQL_CONNECTION_STRING = String(
  process.env.MSSQL_CONNECTION_STRING ||
  (/^mssql:|^sqlserver:/i.test(DATABASE_URL) ? DATABASE_URL : '')
).trim();
const MSSQL_SERVER = String(process.env.MSSQL_SERVER || '').trim();
const isMssql = Boolean(MSSQL_CONNECTION_STRING || MSSQL_SERVER);
const isPg = !isMssql && Boolean(DATABASE_URL);
const dbEngineLabel = isMssql ? 'Microsoft SQL Server' : (isPg ? 'PostgreSQL' : 'SQLite');

let sqliteDb = null;
let pgPool = null;
let mssql = null;
let mssqlPoolPromise = null;

function getMssqlPool() {
  if (mssqlPoolPromise) return mssqlPoolPromise;
  if (!mssql) mssql = require('mssql');
  const config = MSSQL_CONNECTION_STRING
    ? MSSQL_CONNECTION_STRING
    : {
        server: MSSQL_SERVER,
        port: Number(process.env.MSSQL_PORT || 1433),
        database: String(process.env.MSSQL_DATABASE || 'dikshi_chat').trim(),
        user: String(process.env.MSSQL_USER || '').trim(),
        password: String(process.env.MSSQL_PASSWORD || ''),
        options: {
          encrypt: String(process.env.MSSQL_ENCRYPT || 'true').toLowerCase() !== 'false',
          trustServerCertificate: String(process.env.MSSQL_TRUST_SERVER_CERTIFICATE || 'true').toLowerCase() !== 'false',
        },
      };
  mssqlPoolPromise = new mssql.ConnectionPool(config).connect();
  return mssqlPoolPromise;
}

if (isPg) {
  const { Pool } = require('pg');
  const isLocalPg = DATABASE_URL.includes('localhost') || DATABASE_URL.includes('127.0.0.1');
  pgPool = new Pool({
    connectionString: DATABASE_URL,
    ssl: isLocalPg ? false : { rejectUnauthorized: false },
  });
} else if (!isMssql) {
  const { DatabaseSync } = require('node:sqlite');
  const dataDir = path.join(__dirname, 'data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  const dbPath = path.join(dataDir, 'chat.db');
  sqliteDb = new DatabaseSync(dbPath);
}

function toPgSql(sql) {
  let idx = 0;
  return sql.replace(/\?/g, () => `$${++idx}`);
}

async function runMssqlQuery(sql, params = []) {
  const pool = await getMssqlPool();
  const request = pool.request();
  let idx = 0;
  const tsql = sql.replace(/\?/g, () => {
    const name = `p${idx}`;
    request.input(name, params[idx]);
    idx += 1;
    return `@${name}`;
  });
  return request.query(tsql);
}

async function queryAll(sql, params = []) {
  if (isMssql) {
    const res = await runMssqlQuery(sql, params);
    return res.recordset || [];
  }
  if (isPg) {
    const res = await pgPool.query(toPgSql(sql), params);
    return res.rows;
  }
  return sqliteDb.prepare(sql).all(...params);
}

async function queryOne(sql, params = []) {
  if (isMssql) {
    const res = await runMssqlQuery(sql, params);
    return res.recordset?.[0] || undefined;
  }
  if (isPg) {
    const res = await pgPool.query(toPgSql(sql), params);
    return res.rows[0] || undefined;
  }
  return sqliteDb.prepare(sql).get(...params);
}

async function execute(sql, params = []) {
  if (isMssql) {
    const res = await runMssqlQuery(sql, params);
    return {
      changes: res.rowsAffected?.[0] || 0,
      lastInsertRowid: res.recordset?.[0]?.id,
    };
  }
  if (isPg) {
    const res = await pgPool.query(toPgSql(sql), params);
    return {
      changes: res.rowCount || 0,
      lastInsertRowid: res.rows?.[0]?.id,
    };
  }
  const info = sqliteDb.prepare(sql).run(...params);
  return {
    changes: info.changes || 0,
    lastInsertRowid: info.lastInsertRowid,
  };
}

function ensureSqliteColumn(table, column, definition) {
  const cols = sqliteDb.prepare(`PRAGMA table_info(${table})`).all();
  if (!cols.some((c) => c.name === column)) {
    sqliteDb.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

let initPromise = null;

async function initDb() {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    if (isMssql) {
      const pool = await getMssqlPool();
      await pool.request().batch(`
        IF OBJECT_ID('dbo.users', 'U') IS NULL
        CREATE TABLE dbo.users (
          id INT IDENTITY(1,1) PRIMARY KEY,
          email NVARCHAR(255) NOT NULL UNIQUE,
          name NVARCHAR(255) NOT NULL,
          phone NVARCHAR(64) NOT NULL DEFAULT '',
          shop_name NVARCHAR(255) NOT NULL DEFAULT '',
          assigned_to NVARCHAR(255) NOT NULL DEFAULT '',
          avatar_url NVARCHAR(MAX) NOT NULL DEFAULT '',
          location NVARCHAR(500) NOT NULL DEFAULT '',
          chat_status NVARCHAR(32) NOT NULL DEFAULT 'open',
          escalated_to_dev INT NOT NULL DEFAULT 0,
          escalation_note NVARCHAR(MAX) NOT NULL DEFAULT '',
          assigned_dev NVARCHAR(255) NOT NULL DEFAULT '',
          escalated_by NVARCHAR(255) NOT NULL DEFAULT '',
          escalated_to_hw INT NOT NULL DEFAULT 0,
          hw_note NVARCHAR(MAX) NOT NULL DEFAULT '',
          assigned_hw NVARCHAR(255) NOT NULL DEFAULT '',
          hw_escalated_by NVARCHAR(255) NOT NULL DEFAULT '',
          customer_query NVARCHAR(MAX) NOT NULL DEFAULT '',
          dev_done_note NVARCHAR(MAX) NOT NULL DEFAULT '',
          hw_done_note NVARCHAR(MAX) NOT NULL DEFAULT '',
          escalated_to_admin INT NOT NULL DEFAULT 0,
          admin_note NVARCHAR(MAX) NOT NULL DEFAULT '',
          admin_escalated_by NVARCHAR(255) NOT NULL DEFAULT '',
          admin_done_note NVARCHAR(MAX) NOT NULL DEFAULT '',
          history_note NVARCHAR(MAX) NOT NULL DEFAULT '',
          created_at NVARCHAR(32) NOT NULL DEFAULT CONVERT(NVARCHAR(19), GETUTCDATE(), 120),
          last_seen NVARCHAR(32) NOT NULL DEFAULT CONVERT(NVARCHAR(19), GETUTCDATE(), 120)
        );

        IF OBJECT_ID('dbo.otp_codes', 'U') IS NULL
        CREATE TABLE dbo.otp_codes (
          email NVARCHAR(255) PRIMARY KEY,
          name NVARCHAR(255) NOT NULL,
          phone NVARCHAR(64) NOT NULL DEFAULT '',
          shop_name NVARCHAR(255) NOT NULL DEFAULT '',
          location NVARCHAR(500) NOT NULL DEFAULT '',
          code NVARCHAR(32) NOT NULL,
          expires_at BIGINT NOT NULL
        );

        IF OBJECT_ID('dbo.messages', 'U') IS NULL
        CREATE TABLE dbo.messages (
          id INT IDENTITY(1,1) PRIMARY KEY,
          user_id INT NOT NULL REFERENCES dbo.users(id) ON DELETE CASCADE,
          sender_role NVARCHAR(32) NOT NULL,
          sender_name NVARCHAR(255) NOT NULL DEFAULT '',
          body NVARCHAR(MAX) NOT NULL DEFAULT '',
          status NVARCHAR(32) NOT NULL DEFAULT 'sent',
          msg_type NVARCHAR(32) NOT NULL DEFAULT 'text',
          file_url NVARCHAR(MAX) NOT NULL DEFAULT '',
          file_name NVARCHAR(500) NOT NULL DEFAULT '',
          file_mime NVARCHAR(255) NOT NULL DEFAULT '',
          reply_to_id INT NULL,
          reply_to_sender NVARCHAR(255) NOT NULL DEFAULT '',
          reply_to_body NVARCHAR(500) NOT NULL DEFAULT '',
          deleted_for_everyone INT NOT NULL DEFAULT 0,
          created_at NVARCHAR(32) NOT NULL DEFAULT CONVERT(NVARCHAR(19), GETUTCDATE(), 120)
        );

        IF OBJECT_ID('dbo.admin_profile', 'U') IS NULL
        CREATE TABLE dbo.admin_profile (
          id INT PRIMARY KEY CHECK (id = 1),
          email NVARCHAR(255) NOT NULL UNIQUE,
          name NVARCHAR(255) NOT NULL,
          password NVARCHAR(255) NOT NULL,
          avatar_url NVARCHAR(MAX) NOT NULL DEFAULT ''
        );

        IF OBJECT_ID('dbo.team_members', 'U') IS NULL
        CREATE TABLE dbo.team_members (
          id INT IDENTITY(1,1) PRIMARY KEY,
          name NVARCHAR(255) NOT NULL UNIQUE,
          email NVARCHAR(255) NOT NULL DEFAULT '',
          password NVARCHAR(255) NOT NULL DEFAULT ''
        );

        IF OBJECT_ID('dbo.developer_members', 'U') IS NULL
        CREATE TABLE dbo.developer_members (
          id INT IDENTITY(1,1) PRIMARY KEY,
          name NVARCHAR(255) NOT NULL UNIQUE,
          email NVARCHAR(255) NOT NULL DEFAULT '',
          password NVARCHAR(255) NOT NULL DEFAULT ''
        );

        IF OBJECT_ID('dbo.hardware_members', 'U') IS NULL
        CREATE TABLE dbo.hardware_members (
          id INT IDENTITY(1,1) PRIMARY KEY,
          name NVARCHAR(255) NOT NULL UNIQUE,
          email NVARCHAR(255) NOT NULL DEFAULT '',
          password NVARCHAR(255) NOT NULL DEFAULT ''
        );

        IF OBJECT_ID('dbo.activity_logs', 'U') IS NULL
        CREATE TABLE dbo.activity_logs (
          id INT IDENTITY(1,1) PRIMARY KEY,
          user_id INT NOT NULL REFERENCES dbo.users(id) ON DELETE CASCADE,
          customer_name NVARCHAR(255) NOT NULL DEFAULT '',
          shop_name NVARCHAR(255) NOT NULL DEFAULT '',
          event_type NVARCHAR(64) NOT NULL,
          actor_name NVARCHAR(255) NOT NULL DEFAULT '',
          details NVARCHAR(MAX) NOT NULL DEFAULT '',
          created_at NVARCHAR(32) NOT NULL DEFAULT CONVERT(NVARCHAR(19), GETUTCDATE(), 120)
        );

        IF OBJECT_ID('dbo.app_settings', 'U') IS NULL
        CREATE TABLE dbo.app_settings (
          [key] NVARCHAR(255) PRIMARY KEY,
          value NVARCHAR(MAX) NOT NULL
        );

        IF OBJECT_ID('dbo.push_subscriptions', 'U') IS NULL
        CREATE TABLE dbo.push_subscriptions (
          id INT IDENTITY(1,1) PRIMARY KEY,
          role NVARCHAR(32) NOT NULL,
          user_id INT NULL,
          endpoint NVARCHAR(450) NOT NULL UNIQUE,
          subscription_json NVARCHAR(MAX) NOT NULL,
          created_at NVARCHAR(32) NOT NULL DEFAULT CONVERT(NVARCHAR(19), GETUTCDATE(), 120)
        );

        IF OBJECT_ID('dbo.reminders', 'U') IS NULL
        CREATE TABLE dbo.reminders (
          id INT IDENTITY(1,1) PRIMARY KEY,
          user_id INT NOT NULL REFERENCES dbo.users(id) ON DELETE CASCADE,
          customer_name NVARCHAR(255) NOT NULL DEFAULT '',
          shop_name NVARCHAR(255) NOT NULL DEFAULT '',
          phone NVARCHAR(64) NOT NULL DEFAULT '',
          created_by NVARCHAR(255) NOT NULL DEFAULT '',
          owner_key NVARCHAR(255) NOT NULL DEFAULT '',
          role NVARCHAR(32) NOT NULL DEFAULT 'support',
          remind_at NVARCHAR(64) NOT NULL,
          note NVARCHAR(MAX) NOT NULL DEFAULT '',
          status NVARCHAR(32) NOT NULL DEFAULT 'pending',
          created_at NVARCHAR(32) NOT NULL DEFAULT CONVERT(NVARCHAR(19), GETUTCDATE(), 120)
        );

        IF OBJECT_ID('dbo.team_notifications', 'U') IS NULL
        CREATE TABLE dbo.team_notifications (
          id INT IDENTITY(1,1) PRIMARY KEY,
          title NVARCHAR(255) NOT NULL,
          message NVARCHAR(MAX) NOT NULL,
          sender_name NVARCHAR(255) NOT NULL DEFAULT '',
          sender_role NVARCHAR(32) NOT NULL DEFAULT '',
          file_url NVARCHAR(MAX) NOT NULL DEFAULT '',
          file_name NVARCHAR(500) NOT NULL DEFAULT '',
          file_mime NVARCHAR(255) NOT NULL DEFAULT '',
          created_at NVARCHAR(32) NOT NULL DEFAULT CONVERT(NVARCHAR(19), GETUTCDATE(), 120)
        );

        IF OBJECT_ID('dbo.uploaded_files', 'U') IS NULL
        CREATE TABLE dbo.uploaded_files (
          filename NVARCHAR(255) PRIMARY KEY,
          mime NVARCHAR(255) NOT NULL DEFAULT 'application/octet-stream',
          data_base64 NVARCHAR(MAX) NOT NULL,
          created_at NVARCHAR(32) NOT NULL DEFAULT CONVERT(NVARCHAR(19), GETUTCDATE(), 120)
        );

        IF OBJECT_ID('dbo.feedbacks', 'U') IS NULL
        CREATE TABLE dbo.feedbacks (
          id INT IDENTITY(1,1) PRIMARY KEY,
          user_id INT NOT NULL REFERENCES dbo.users(id) ON DELETE CASCADE,
          customer_name NVARCHAR(255) NOT NULL DEFAULT '',
          shop_name NVARCHAR(255) NOT NULL DEFAULT '',
          support_member NVARCHAR(255) NOT NULL DEFAULT '',
          developer_name NVARCHAR(255) NOT NULL DEFAULT '',
          hardware_tech NVARCHAR(255) NOT NULL DEFAULT '',
          rating INT NOT NULL,
          quick_tags NVARCHAR(500) NOT NULL DEFAULT '',
          comment NVARCHAR(MAX) NOT NULL DEFAULT '',
          created_at NVARCHAR(32) NOT NULL DEFAULT CONVERT(NVARCHAR(19), GETUTCDATE(), 120)
        );

        IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_messages_user_id' AND object_id = OBJECT_ID('dbo.messages'))
          CREATE INDEX idx_messages_user_id ON dbo.messages(user_id, id);
        IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_activity_user_id' AND object_id = OBJECT_ID('dbo.activity_logs'))
          CREATE INDEX idx_activity_user_id ON dbo.activity_logs(user_id, id);
      `);
    } else if (isPg) {
      await pgPool.query(`
        CREATE TABLE IF NOT EXISTS users (
          id SERIAL PRIMARY KEY,
          email TEXT UNIQUE NOT NULL,
          name TEXT NOT NULL,
          phone TEXT NOT NULL DEFAULT '',
          shop_name TEXT NOT NULL DEFAULT '',
          assigned_to TEXT NOT NULL DEFAULT '',
          avatar_url TEXT NOT NULL DEFAULT '',
          location TEXT NOT NULL DEFAULT '',
          chat_status TEXT NOT NULL DEFAULT 'open',
          created_at TEXT NOT NULL DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS'),
          last_seen TEXT NOT NULL DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
        );

        CREATE TABLE IF NOT EXISTS otp_codes (
          email TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          phone TEXT NOT NULL DEFAULT '',
          shop_name TEXT NOT NULL DEFAULT '',
          location TEXT NOT NULL DEFAULT '',
          code TEXT NOT NULL,
          expires_at BIGINT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS messages (
          id SERIAL PRIMARY KEY,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          sender_role TEXT NOT NULL CHECK (sender_role IN ('user', 'admin', 'bot')),
          sender_name TEXT NOT NULL DEFAULT '',
          body TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'sent' CHECK (status IN ('sent', 'delivered', 'read')),
          msg_type TEXT NOT NULL DEFAULT 'text',
          file_url TEXT NOT NULL DEFAULT '',
          file_name TEXT NOT NULL DEFAULT '',
          file_mime TEXT NOT NULL DEFAULT '',
          reply_to_id INTEGER,
          reply_to_sender TEXT NOT NULL DEFAULT '',
          reply_to_body TEXT NOT NULL DEFAULT '',
          deleted_for_everyone INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
        );

        CREATE TABLE IF NOT EXISTS admin_profile (
          id INTEGER PRIMARY KEY CHECK (id = 1),
          email TEXT NOT NULL,
          password TEXT NOT NULL,
          name TEXT NOT NULL,
          avatar_url TEXT NOT NULL DEFAULT ''
        );

        CREATE TABLE IF NOT EXISTS team_members (
          id SERIAL PRIMARY KEY,
          name TEXT UNIQUE NOT NULL
        );

        CREATE TABLE IF NOT EXISTS developer_members (
          id SERIAL PRIMARY KEY,
          name TEXT UNIQUE NOT NULL
        );

        CREATE TABLE IF NOT EXISTS hardware_members (
          id SERIAL PRIMARY KEY,
          name TEXT UNIQUE NOT NULL,
          email TEXT NOT NULL DEFAULT '',
          password TEXT NOT NULL DEFAULT ''
        );

        CREATE TABLE IF NOT EXISTS app_settings (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS push_subscriptions (
          id SERIAL PRIMARY KEY,
          role TEXT NOT NULL,
          user_id INTEGER,
          endpoint TEXT UNIQUE NOT NULL,
          subscription_json TEXT NOT NULL,
          created_at TEXT NOT NULL DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
        );

        CREATE TABLE IF NOT EXISTS activity_logs (
          id SERIAL PRIMARY KEY,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          customer_name TEXT NOT NULL DEFAULT '',
          shop_name TEXT NOT NULL DEFAULT '',
          event_type TEXT NOT NULL,
          actor_name TEXT NOT NULL DEFAULT '',
          details TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
        );

        CREATE TABLE IF NOT EXISTS reminders (
          id SERIAL PRIMARY KEY,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          customer_name TEXT NOT NULL DEFAULT '',
          shop_name TEXT NOT NULL DEFAULT '',
          phone TEXT NOT NULL DEFAULT '',
          created_by TEXT NOT NULL DEFAULT '',
          owner_key TEXT NOT NULL DEFAULT '',
          role TEXT NOT NULL DEFAULT 'support',
          remind_at TEXT NOT NULL,
          note TEXT NOT NULL DEFAULT '',
          status TEXT NOT NULL DEFAULT 'pending',
          created_at TEXT NOT NULL DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
        );

        CREATE TABLE IF NOT EXISTS team_notifications (
          id SERIAL PRIMARY KEY,
          title TEXT NOT NULL,
          message TEXT NOT NULL,
          sender_name TEXT NOT NULL DEFAULT '',
          sender_role TEXT NOT NULL DEFAULT '',
          file_url TEXT NOT NULL DEFAULT '',
          file_name TEXT NOT NULL DEFAULT '',
          file_mime TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
        );

        CREATE TABLE IF NOT EXISTS feedbacks (
          id SERIAL PRIMARY KEY,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          customer_name TEXT NOT NULL DEFAULT '',
          shop_name TEXT NOT NULL DEFAULT '',
          support_member TEXT NOT NULL DEFAULT '',
          developer_name TEXT NOT NULL DEFAULT '',
          hardware_tech TEXT NOT NULL DEFAULT '',
          rating INTEGER NOT NULL,
          quick_tags TEXT NOT NULL DEFAULT '',
          comment TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
        );

        CREATE INDEX IF NOT EXISTS idx_messages_user_id ON messages(user_id, id);
        CREATE INDEX IF NOT EXISTS idx_activity_user_id ON activity_logs(user_id, id);

        CREATE TABLE IF NOT EXISTS uploaded_files (
          filename TEXT PRIMARY KEY,
          mime TEXT NOT NULL DEFAULT 'application/octet-stream',
          data_base64 TEXT NOT NULL,
          created_at TEXT NOT NULL DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
        );

        ALTER TABLE users ADD COLUMN IF NOT EXISTS escalated_to_dev INTEGER NOT NULL DEFAULT 0;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS escalation_note TEXT NOT NULL DEFAULT '';
        ALTER TABLE users ADD COLUMN IF NOT EXISTS assigned_dev TEXT NOT NULL DEFAULT '';
        ALTER TABLE users ADD COLUMN IF NOT EXISTS escalated_by TEXT NOT NULL DEFAULT '';
        ALTER TABLE team_members ADD COLUMN IF NOT EXISTS email TEXT NOT NULL DEFAULT '';
        ALTER TABLE team_members ADD COLUMN IF NOT EXISTS password TEXT NOT NULL DEFAULT '';
        ALTER TABLE developer_members ADD COLUMN IF NOT EXISTS email TEXT NOT NULL DEFAULT '';
        ALTER TABLE developer_members ADD COLUMN IF NOT EXISTS password TEXT NOT NULL DEFAULT '';
        ALTER TABLE users ADD COLUMN IF NOT EXISTS escalated_to_hw INTEGER NOT NULL DEFAULT 0;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS hw_note TEXT NOT NULL DEFAULT '';
        ALTER TABLE users ADD COLUMN IF NOT EXISTS assigned_hw TEXT NOT NULL DEFAULT '';
        ALTER TABLE users ADD COLUMN IF NOT EXISTS hw_escalated_by TEXT NOT NULL DEFAULT '';
        ALTER TABLE users ADD COLUMN IF NOT EXISTS customer_query TEXT NOT NULL DEFAULT '';
        ALTER TABLE users ADD COLUMN IF NOT EXISTS dev_done_note TEXT NOT NULL DEFAULT '';
        ALTER TABLE users ADD COLUMN IF NOT EXISTS hw_done_note TEXT NOT NULL DEFAULT '';
        ALTER TABLE users ADD COLUMN IF NOT EXISTS escalated_to_admin INTEGER NOT NULL DEFAULT 0;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS admin_note TEXT NOT NULL DEFAULT '';
        ALTER TABLE users ADD COLUMN IF NOT EXISTS admin_escalated_by TEXT NOT NULL DEFAULT '';
        ALTER TABLE users ADD COLUMN IF NOT EXISTS admin_done_note TEXT NOT NULL DEFAULT '';
        ALTER TABLE users ADD COLUMN IF NOT EXISTS history_note TEXT NOT NULL DEFAULT '';
        ALTER TABLE reminders ADD COLUMN IF NOT EXISTS owner_key TEXT NOT NULL DEFAULT '';
        ALTER TABLE messages ADD COLUMN IF NOT EXISTS reply_to_id INTEGER;
        ALTER TABLE messages ADD COLUMN IF NOT EXISTS reply_to_sender TEXT NOT NULL DEFAULT '';
        ALTER TABLE messages ADD COLUMN IF NOT EXISTS reply_to_body TEXT NOT NULL DEFAULT '';
      `);
    } else {
      sqliteDb.exec(`
        PRAGMA journal_mode = WAL;
        PRAGMA foreign_keys = ON;

        CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          email TEXT UNIQUE NOT NULL,
          name TEXT NOT NULL,
          phone TEXT NOT NULL DEFAULT '',
          shop_name TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          last_seen TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS otp_codes (
          email TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          phone TEXT NOT NULL DEFAULT '',
          shop_name TEXT NOT NULL DEFAULT '',
          code TEXT NOT NULL,
          expires_at INTEGER NOT NULL
        );

        CREATE TABLE IF NOT EXISTS messages (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          sender_role TEXT NOT NULL CHECK (sender_role IN ('user', 'admin', 'bot')),
          body TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'sent' CHECK (status IN ('sent', 'delivered', 'read')),
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS admin_profile (
          id INTEGER PRIMARY KEY CHECK (id = 1),
          email TEXT NOT NULL,
          password TEXT NOT NULL,
          name TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS team_members (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT UNIQUE NOT NULL
        );

        CREATE TABLE IF NOT EXISTS developer_members (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT UNIQUE NOT NULL
        );

        CREATE TABLE IF NOT EXISTS hardware_members (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT UNIQUE NOT NULL,
          email TEXT NOT NULL DEFAULT '',
          password TEXT NOT NULL DEFAULT ''
        );

        CREATE TABLE IF NOT EXISTS app_settings (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS push_subscriptions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          role TEXT NOT NULL,
          user_id INTEGER,
          endpoint TEXT UNIQUE NOT NULL,
          subscription_json TEXT NOT NULL,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS activity_logs (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          customer_name TEXT NOT NULL DEFAULT '',
          shop_name TEXT NOT NULL DEFAULT '',
          event_type TEXT NOT NULL,
          actor_name TEXT NOT NULL DEFAULT '',
          details TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS reminders (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          customer_name TEXT NOT NULL DEFAULT '',
          shop_name TEXT NOT NULL DEFAULT '',
          phone TEXT NOT NULL DEFAULT '',
          created_by TEXT NOT NULL DEFAULT '',
          owner_key TEXT NOT NULL DEFAULT '',
          role TEXT NOT NULL DEFAULT 'support',
          remind_at TEXT NOT NULL,
          note TEXT NOT NULL DEFAULT '',
          status TEXT NOT NULL DEFAULT 'pending',
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS team_notifications (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          title TEXT NOT NULL,
          message TEXT NOT NULL,
          sender_name TEXT NOT NULL DEFAULT '',
          sender_role TEXT NOT NULL DEFAULT '',
          file_url TEXT NOT NULL DEFAULT '',
          file_name TEXT NOT NULL DEFAULT '',
          file_mime TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS uploaded_files (
          filename TEXT PRIMARY KEY,
          mime TEXT NOT NULL DEFAULT 'application/octet-stream',
          data_base64 TEXT NOT NULL,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS feedbacks (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          customer_name TEXT NOT NULL DEFAULT '',
          shop_name TEXT NOT NULL DEFAULT '',
          support_member TEXT NOT NULL DEFAULT '',
          developer_name TEXT NOT NULL DEFAULT '',
          hardware_tech TEXT NOT NULL DEFAULT '',
          rating INTEGER NOT NULL,
          quick_tags TEXT NOT NULL DEFAULT '',
          comment TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE INDEX IF NOT EXISTS idx_messages_user_id ON messages(user_id, id);
        CREATE INDEX IF NOT EXISTS idx_activity_user_id ON activity_logs(user_id, id);
      `);

      const row = sqliteDb.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'team_members'").get();
      if (row && row.sql && row.sql.includes('BETWEEN 1 AND 5')) {
        sqliteDb.exec(`
          CREATE TABLE team_members_new (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT UNIQUE NOT NULL
          );
          INSERT OR IGNORE INTO team_members_new (name) SELECT name FROM team_members ORDER BY id ASC;
          DROP TABLE team_members;
          ALTER TABLE team_members_new RENAME TO team_members;
        `);
      }

      ensureSqliteColumn('users', 'phone', "TEXT NOT NULL DEFAULT ''");
      ensureSqliteColumn('users', 'shop_name', "TEXT NOT NULL DEFAULT ''");
      ensureSqliteColumn('users', 'assigned_to', "TEXT NOT NULL DEFAULT ''");
      ensureSqliteColumn('users', 'avatar_url', "TEXT NOT NULL DEFAULT ''");
      ensureSqliteColumn('users', 'location', "TEXT NOT NULL DEFAULT ''");
      ensureSqliteColumn('users', 'chat_status', "TEXT NOT NULL DEFAULT 'open'");
      ensureSqliteColumn('users', 'escalated_to_dev', 'INTEGER NOT NULL DEFAULT 0');
      ensureSqliteColumn('users', 'escalation_note', "TEXT NOT NULL DEFAULT ''");
      ensureSqliteColumn('users', 'assigned_dev', "TEXT NOT NULL DEFAULT ''");
      ensureSqliteColumn('users', 'escalated_by', "TEXT NOT NULL DEFAULT ''");
      ensureSqliteColumn('team_members', 'email', "TEXT NOT NULL DEFAULT ''");
      ensureSqliteColumn('team_members', 'password', "TEXT NOT NULL DEFAULT ''");
      ensureSqliteColumn('developer_members', 'email', "TEXT NOT NULL DEFAULT ''");
      ensureSqliteColumn('developer_members', 'password', "TEXT NOT NULL DEFAULT ''");
      ensureSqliteColumn('users', 'escalated_to_hw', 'INTEGER NOT NULL DEFAULT 0');
      ensureSqliteColumn('users', 'hw_note', "TEXT NOT NULL DEFAULT ''");
      ensureSqliteColumn('users', 'assigned_hw', "TEXT NOT NULL DEFAULT ''");
      ensureSqliteColumn('users', 'hw_escalated_by', "TEXT NOT NULL DEFAULT ''");
      ensureSqliteColumn('users', 'customer_query', "TEXT NOT NULL DEFAULT ''");
      ensureSqliteColumn('users', 'dev_done_note', "TEXT NOT NULL DEFAULT ''");
      ensureSqliteColumn('users', 'hw_done_note', "TEXT NOT NULL DEFAULT ''");
      ensureSqliteColumn('users', 'escalated_to_admin', 'INTEGER NOT NULL DEFAULT 0');
      ensureSqliteColumn('users', 'admin_note', "TEXT NOT NULL DEFAULT ''");
      ensureSqliteColumn('users', 'admin_escalated_by', "TEXT NOT NULL DEFAULT ''");
      ensureSqliteColumn('users', 'admin_done_note', "TEXT NOT NULL DEFAULT ''");
      ensureSqliteColumn('users', 'history_note', "TEXT NOT NULL DEFAULT ''");
      ensureSqliteColumn('reminders', 'owner_key', "TEXT NOT NULL DEFAULT ''");
      await execute("UPDATE reminders SET owner_key = lower(role) || ':' || lower(created_by) WHERE owner_key = ''");
      ensureSqliteColumn('admin_profile', 'avatar_url', "TEXT NOT NULL DEFAULT ''");
      ensureSqliteColumn('otp_codes', 'phone', "TEXT NOT NULL DEFAULT ''");
      ensureSqliteColumn('otp_codes', 'shop_name', "TEXT NOT NULL DEFAULT ''");
      ensureSqliteColumn('otp_codes', 'location', "TEXT NOT NULL DEFAULT ''");
      ensureSqliteColumn('messages', 'msg_type', "TEXT NOT NULL DEFAULT 'text'");
      ensureSqliteColumn('messages', 'file_url', "TEXT NOT NULL DEFAULT ''");
      ensureSqliteColumn('messages', 'file_name', "TEXT NOT NULL DEFAULT ''");
      ensureSqliteColumn('messages', 'file_mime', "TEXT NOT NULL DEFAULT ''");
      ensureSqliteColumn('messages', 'reply_to_id', 'INTEGER');
      ensureSqliteColumn('messages', 'reply_to_sender', "TEXT NOT NULL DEFAULT ''");
      ensureSqliteColumn('messages', 'reply_to_body', "TEXT NOT NULL DEFAULT ''");
      ensureSqliteColumn('messages', 'deleted_for_everyone', 'INTEGER NOT NULL DEFAULT 0');
      ensureSqliteColumn('messages', 'sender_name', "TEXT NOT NULL DEFAULT ''");
    }

    if (isMssql) {
      await execute("UPDATE reminders SET owner_key = LOWER(role) + ':' + LOWER(created_by) WHERE owner_key = ''");
    } else if (isPg) {
      await execute("UPDATE reminders SET owner_key = lower(role) || ':' || lower(created_by) WHERE owner_key = ''");
    }

    const countRow = await queryOne('SELECT COUNT(*) AS c FROM team_members');
    if (Number(countRow?.c || 0) === 0) {
      for (let i = 1; i <= 5; i += 1) {
        if (isMssql) {
          await execute('IF NOT EXISTS (SELECT 1 FROM dbo.team_members WHERE name = ?) INSERT INTO dbo.team_members (name) VALUES (?)', [`Member ${i}`, `Member ${i}`]);
        } else if (isPg) {
          await execute('INSERT INTO team_members (name) VALUES (?) ON CONFLICT (name) DO NOTHING', [`Member ${i}`]);
        } else {
          await execute('INSERT OR IGNORE INTO team_members (name) VALUES (?)', [`Member ${i}`]);
        }
      }
    }

    const devCountRow = await queryOne('SELECT COUNT(*) AS c FROM developer_members');
    if (Number(devCountRow?.c || 0) === 0) {
      for (let i = 1; i <= 3; i += 1) {
        if (isMssql) {
          await execute('IF NOT EXISTS (SELECT 1 FROM dbo.developer_members WHERE name = ?) INSERT INTO dbo.developer_members (name) VALUES (?)', [`Developer ${i}`, `Developer ${i}`]);
        } else if (isPg) {
          await execute('INSERT INTO developer_members (name) VALUES (?) ON CONFLICT (name) DO NOTHING', [`Developer ${i}`]);
        } else {
          await execute('INSERT OR IGNORE INTO developer_members (name) VALUES (?)', [`Developer ${i}`]);
        }
      }
    }
  })();

  return initPromise;
}

function nowUtcSql() {
  if (isMssql) return "CONVERT(NVARCHAR(19), GETUTCDATE(), 120)";
  return isPg
    ? "TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')"
    : "datetime('now')";
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

async function upsertUser(email, name, phone = '', shopName = '', location = '') {
  await initDb();
  const cleanEmail = normalizeEmail(email);
  const cleanName = String(name || '').trim() || cleanEmail.split('@')[0];
  const cleanPhone = String(phone || '').trim();
  const cleanShop = String(shopName || '').trim();
  const cleanLocation = String(location || '').trim();

  const existing = await queryOne('SELECT * FROM users WHERE email = ?', [cleanEmail]);
  if (existing) {
    await execute(
      `
      UPDATE users
      SET name = ?,
          phone = COALESCE(NULLIF(?, ''), phone),
          shop_name = COALESCE(NULLIF(?, ''), shop_name),
          location = COALESCE(NULLIF(?, ''), location),
          last_seen = ${nowUtcSql()}
      WHERE id = ?
      `,
      [cleanName, cleanPhone, cleanShop, cleanLocation, existing.id]
    );
    return queryOne('SELECT * FROM users WHERE id = ?', [existing.id]);
  }

  const insertSql = isMssql
    ? 'INSERT INTO users (email, name, phone, shop_name, location) OUTPUT INSERTED.id VALUES (?, ?, ?, ?, ?)'
    : (isPg
      ? 'INSERT INTO users (email, name, phone, shop_name, location) VALUES (?, ?, ?, ?, ?) RETURNING id'
      : 'INSERT INTO users (email, name, phone, shop_name, location) VALUES (?, ?, ?, ?, ?)');
  const result = await execute(insertSql, [cleanEmail, cleanName, cleanPhone, cleanShop, cleanLocation]);
  return queryOne('SELECT * FROM users WHERE id = ?', [result.lastInsertRowid]);
}

async function updateUserLastSeen(userId) {
  await initDb();
  await execute(`UPDATE users SET last_seen = ${nowUtcSql()} WHERE id = ?`, [userId]);
}

async function getUserById(userId) {
  await initDb();
  return queryOne('SELECT * FROM users WHERE id = ?', [userId]);
}

async function getUserByEmail(email) {
  await initDb();
  return queryOne('SELECT * FROM users WHERE email = ?', [normalizeEmail(email)]);
}

async function saveOtp(email, name, phone, shopName, code, ttlMs = 10 * 60 * 1000, location = '') {
  await initDb();
  const cleanEmail = normalizeEmail(email);
  const cleanName = String(name || '').trim() || cleanEmail.split('@')[0];
  const cleanPhone = String(phone || '').trim();
  const cleanShop = String(shopName || '').trim();
  const cleanLocation = String(location || '').trim();
  const expiresAt = Date.now() + ttlMs;

  if (isMssql) {
    await execute(
      `MERGE dbo.otp_codes AS t
       USING (SELECT ? AS email, ? AS name, ? AS phone, ? AS shop_name, ? AS location, ? AS code, ? AS expires_at) AS s
       ON t.email = s.email
       WHEN MATCHED THEN UPDATE SET name = s.name, phone = s.phone, shop_name = s.shop_name, location = s.location, code = s.code, expires_at = s.expires_at
       WHEN NOT MATCHED THEN INSERT (email, name, phone, shop_name, location, code, expires_at) VALUES (s.email, s.name, s.phone, s.shop_name, s.location, s.code, s.expires_at);`,
      [cleanEmail, cleanName, cleanPhone, cleanShop, cleanLocation, String(code), expiresAt]
    );
  } else {
    await execute(
      `
      INSERT INTO otp_codes (email, name, phone, shop_name, location, code, expires_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(email) DO UPDATE SET
        name = excluded.name,
        phone = excluded.phone,
        shop_name = excluded.shop_name,
        location = excluded.location,
        code = excluded.code,
        expires_at = excluded.expires_at
      `,
      [cleanEmail, cleanName, cleanPhone, cleanShop, cleanLocation, String(code), expiresAt]
    );
  }
}

async function verifyOtp(email, code) {
  await initDb();
  const cleanEmail = normalizeEmail(email);
  const row = await queryOne('SELECT * FROM otp_codes WHERE email = ?', [cleanEmail]);
  if (!row) return { ok: false, reason: 'No OTP requested for this email.' };
  if (Date.now() > Number(row.expires_at)) {
    await execute('DELETE FROM otp_codes WHERE email = ?', [cleanEmail]);
    return { ok: false, reason: 'OTP has expired. Please request a new code.' };
  }
  if (row.code !== String(code).trim()) {
    return { ok: false, reason: 'Invalid verification code.' };
  }

  await execute('DELETE FROM otp_codes WHERE email = ?', [cleanEmail]);
  const user = await upsertUser(cleanEmail, row.name, row.phone, row.shop_name, row.location || '');
  return { ok: true, user };
}

async function addMessage(userId, senderRole, body, status = 'sent', attachment = null, senderName = '', replyTo = null) {
  await initDb();
  const cleanBody = String(body || '').trim();
  const msgType = attachment?.msg_type || 'text';
  const fileUrl = String(attachment?.file_url || '');
  const fileName = String(attachment?.file_name || '');
  const fileMime = String(attachment?.file_mime || '');
  const cleanSenderName = String(senderName || '').trim();
  const replyToId = Number(replyTo?.id) || null;
  const replyToSender = String(replyTo?.sender || '').trim();
  const replyToBody = String(replyTo?.body || '').trim().slice(0, 500);

  if (!cleanBody && !fileUrl) {
    throw new Error('Message body or attachment is required');
  }

  const insertSql = isMssql
    ? `INSERT INTO messages (user_id, sender_role, sender_name, body, status, msg_type, file_url, file_name, file_mime, reply_to_id, reply_to_sender, reply_to_body)
       OUTPUT INSERTED.id
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    : (isPg
      ? `INSERT INTO messages (user_id, sender_role, sender_name, body, status, msg_type, file_url, file_name, file_mime, reply_to_id, reply_to_sender, reply_to_body)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`
      : `INSERT INTO messages (user_id, sender_role, sender_name, body, status, msg_type, file_url, file_name, file_mime, reply_to_id, reply_to_sender, reply_to_body)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);

  const info = await execute(insertSql, [
    userId,
    senderRole,
    cleanSenderName,
    cleanBody,
    status,
    msgType,
    fileUrl,
    fileName,
    fileMime,
    replyToId,
    replyToSender,
    replyToBody,
  ]);

  const saved = await queryOne('SELECT * FROM messages WHERE id = ?', [info.lastInsertRowid]);
  const [enriched] = await attachStaffTeamLabels([saved]);
  return enriched;
}

async function attachStaffTeamLabels(messages) {
  if (!Array.isArray(messages) || messages.length === 0) return messages || [];
  const [devRows, hwRows] = await Promise.all([
    queryAll('SELECT name FROM developer_members'),
    queryAll('SELECT name FROM hardware_members'),
  ]);
  const devSet = new Set(['Developer', ...devRows.map((d) => String(d.name || '').trim()).filter(Boolean)]);
  const hwSet = new Set(['Hardware Team', 'Field Service', ...hwRows.map((h) => String(h.name || '').trim()).filter(Boolean)]);
  return messages.map((m) => {
    if (!m || m.sender_role !== 'admin') return m;
    const name = String(m.sender_name || '').trim();
    let team = 'Support';
    if (name === 'Admin') team = 'Admin';
    else if (devSet.has(name)) team = 'Developer';
    else if (hwSet.has(name)) team = 'Field';
    return { ...m, sender_team: team };
  });
}

async function getMessagesForUser(userId) {
  await initDb();
  const rows = await queryAll(
    `
    SELECT id, user_id, sender_role, sender_name, body, status, msg_type, file_url, file_name, file_mime, reply_to_id, reply_to_sender, reply_to_body, deleted_for_everyone, created_at
    FROM messages
    WHERE user_id = ?
    ORDER BY id ASC
    `,
    [userId]
  );
  return attachStaffTeamLabels(rows);
}

async function deleteMessageForEveryone(messageId, requesterRole, requesterUserId = null) {
  await initDb();
  const msg = await queryOne('SELECT * FROM messages WHERE id = ?', [Number(messageId)]);
  if (!msg) return { ok: false, reason: 'Message not found' };

  if (requesterRole === 'user') {
    if (Number(msg.user_id) !== Number(requesterUserId) || msg.sender_role !== 'user') {
      return { ok: false, reason: 'You can only delete your own messages' };
    }
  } else if (requesterRole === 'admin') {
    if (msg.sender_role !== 'admin' && msg.sender_role !== 'bot') {
      return { ok: false, reason: 'Support team can only delete support messages' };
    }
  } else {
    return { ok: false, reason: 'Unauthorized' };
  }

  await execute(
    `
    UPDATE messages
    SET deleted_for_everyone = 1,
        body = 'This message was deleted',
        msg_type = 'text',
        file_url = '',
        file_name = '',
        file_mime = ''
    WHERE id = ?
    `,
    [msg.id]
  );

  const updated = await queryOne('SELECT * FROM messages WHERE id = ?', [msg.id]);
  return { ok: true, message: updated, oldFileUrl: msg.file_url };
}

async function markMessagesRead(userId, readerRole) {
  await initDb();
  if (readerRole === 'admin') {
    const res = await execute(
      `
      UPDATE messages
      SET status = 'read'
      WHERE user_id = ? AND sender_role = 'user' AND status != 'read'
      `,
      [userId]
    );
    return res.changes;
  }

  const res = await execute(
    `
    UPDATE messages
    SET status = 'read'
    WHERE user_id = ? AND sender_role IN ('admin', 'bot') AND status != 'read'
    `,
    [userId]
  );
  return res.changes;
}

async function getConversationsForAdmin() {
  await initDb();
  const handledSubquery = isMssql
    ? `SELECT STRING_AGG(d.sender_name, ',')
       FROM (
         SELECT DISTINCT hm.sender_name
         FROM messages hm
         WHERE hm.user_id = u.id AND hm.sender_role = 'admin' AND hm.sender_name != ''
       ) d`
    : `SELECT ${isPg ? "STRING_AGG(DISTINCT hm.sender_name, ',')" : 'GROUP_CONCAT(DISTINCT hm.sender_name)'}
       FROM messages hm
       WHERE hm.user_id = u.id AND hm.sender_role = 'admin' AND hm.sender_name != ''`;
  const lastMsgSubquery = isMssql
    ? 'SELECT TOP 1 id FROM messages WHERE user_id = u.id ORDER BY id DESC'
    : 'SELECT id FROM messages WHERE user_id = u.id ORDER BY id DESC LIMIT 1';
  const rows = await queryAll(`
    SELECT
      u.id AS user_id,
      u.email,
      u.name,
      u.phone,
      u.shop_name,
      u.assigned_to,
      u.avatar_url,
      u.location,
      u.chat_status,
      u.escalated_to_dev,
      u.escalation_note,
      u.assigned_dev,
      u.escalated_by,
      u.escalated_to_hw,
      u.hw_note,
      u.assigned_hw,
      u.hw_escalated_by,
      u.customer_query,
      u.dev_done_note,
      u.hw_done_note,
      u.escalated_to_admin,
      u.admin_note,
      u.admin_escalated_by,
      u.admin_done_note,
      u.last_seen,
      u.created_at,
      m.body AS last_message,
      m.msg_type AS last_msg_type,
      m.file_name AS last_file_name,
      m.deleted_for_everyone AS last_deleted,
      m.sender_role AS last_sender_role,
      m.created_at AS last_message_at,
      (${handledSubquery}) AS handled_by,
      (
        SELECT COUNT(*)
        FROM messages um
        WHERE um.user_id = u.id AND um.sender_role = 'user' AND um.status != 'read'
      ) AS unread_count
    FROM users u
    LEFT JOIN messages m ON m.id = (${lastMsgSubquery})
    ORDER BY COALESCE(m.id, 0) DESC, u.id DESC
  `);
  return rows.map((r) => ({
    ...r,
    unread_count: Number(r.unread_count || 0),
    handled_members: r.handled_by
      ? String(r.handled_by).split(',').map((s) => s.trim()).filter(Boolean)
      : [],
  }));
}

async function ensureAdminProfile(email, password, name) {
  await initDb();
  const existing = await queryOne('SELECT * FROM admin_profile WHERE id = 1');
  if (!existing) {
    await execute('INSERT INTO admin_profile (id, email, password, name) VALUES (1, ?, ?, ?)', [
      normalizeEmail(email),
      String(password),
      String(name || 'Support Team'),
    ]);
  }
  return queryOne('SELECT * FROM admin_profile WHERE id = 1');
}

async function getAdminProfile() {
  await initDb();
  return queryOne('SELECT * FROM admin_profile WHERE id = 1');
}

async function updateAdminProfile({ name, email, password, avatarUrl }) {
  await initDb();
  const current = await getAdminProfile();
  if (!current) return null;

  const cleanName = String(name || '').trim() || current.name;
  const cleanEmail = email ? normalizeEmail(email) : current.email;
  const cleanPassword = password ? String(password) : current.password;
  const cleanAvatar = avatarUrl !== undefined ? String(avatarUrl || '').trim() : (current.avatar_url || '');

  await execute('UPDATE admin_profile SET name = ?, email = ?, password = ?, avatar_url = ? WHERE id = 1', [
    cleanName,
    cleanEmail,
    cleanPassword,
    cleanAvatar,
  ]);

  const updated = await getAdminProfile();
  return { email: updated.email, name: updated.name, avatar_url: updated.avatar_url || '', role: 'admin' };
}

async function updateUserProfile(userId, { name, shopName, phone, email, avatarUrl, location }) {
  await initDb();
  const current = await getUserById(userId);
  if (!current) return { ok: false, reason: 'User not found' };

  const cleanName = String(name || '').trim();
  const cleanShop = String(shopName || '').trim();
  const cleanPhone = String(phone || '').trim();
  const cleanEmail = normalizeEmail(email);
  const cleanAvatar = avatarUrl !== undefined ? String(avatarUrl || '').trim() : (current.avatar_url || '');
  const cleanLocation = location !== undefined ? String(location || '').trim() : (current.location || '');

  if (!cleanName || !cleanShop || !cleanPhone || !cleanEmail) {
    return { ok: false, reason: 'Name, Shop Name, Phone Number, and Email are all required.' };
  }

  if (cleanEmail !== current.email) {
    const conflict = await getUserByEmail(cleanEmail);
    if (conflict && Number(conflict.id) !== Number(current.id)) {
      return { ok: false, reason: 'That email is already used by another account.' };
    }
  }

  await execute(
    `
    UPDATE users
    SET name = ?, shop_name = ?, phone = ?, email = ?, avatar_url = ?, location = ?, last_seen = ${nowUtcSql()}
    WHERE id = ?
    `,
    [cleanName, cleanShop, cleanPhone, cleanEmail, cleanAvatar, cleanLocation, current.id]
  );

  return { ok: true, user: await getUserById(current.id) };
}

async function isMemberInUse(memberName) {
  await initDb();
  const assignedCount = await queryOne('SELECT COUNT(*) AS c FROM users WHERE assigned_to = ?', [memberName]);
  const chattedCount = await queryOne(
    "SELECT COUNT(*) AS c FROM messages WHERE sender_role = 'admin' AND sender_name = ?",
    [memberName]
  );
  return Number(assignedCount?.c || 0) > 0 || Number(chattedCount?.c || 0) > 0;
}

async function getTeamMembers() {
  await initDb();
  const rows = await queryAll('SELECT id, name, email FROM team_members ORDER BY id ASC');
  return Promise.all(rows.map(async (m) => ({ ...m, in_use: await isMemberInUse(m.name) })));
}

async function addTeamMember(name, email = '', password = '') {
  await initDb();
  const cleanName = String(name || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPass = String(password || '');
  if (!cleanName) return { ok: false, reason: 'Member name is required.' };
  const exists = await queryOne('SELECT id FROM team_members WHERE LOWER(name) = LOWER(?)', [cleanName]);
  if (exists) return { ok: false, reason: 'A member with this name already exists.' };
  if (cleanEmail) {
    const emailExists = await queryOne('SELECT id FROM team_members WHERE LOWER(email) = LOWER(?)', [cleanEmail]);
    if (emailExists) return { ok: false, reason: 'A member with this email already exists.' };
  }

  await execute('INSERT INTO team_members (name, email, password) VALUES (?, ?, ?)', [cleanName, cleanEmail, cleanPass]);
  const created = await queryOne('SELECT id, name, email FROM team_members WHERE LOWER(name) = LOWER(?)', [cleanName]);
  return { ok: true, member: created, members: await getTeamMembers() };
}

async function authenticateTeamMember(email, password) {
  await initDb();
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail || !password) return null;
  const row = await queryOne("SELECT * FROM team_members WHERE LOWER(email) = LOWER(?) AND email != ''", [cleanEmail]);
  if (!row || row.password !== String(password)) return null;
  return { id: row.id, name: row.name, email: row.email };
}

async function removeTeamMember(memberId) {
  await initDb();
  const member = await queryOne('SELECT id, name FROM team_members WHERE id = ?', [Number(memberId)]);
  if (!member) return { ok: false, reason: 'Member not found.' };

  if (await isMemberInUse(member.name)) {
    return {
      ok: false,
      reason: `Cannot remove "${member.name}" because they are assigned to or have chatted in an active conversation. Delete that chat first.`,
    };
  }

  await execute('DELETE FROM team_members WHERE id = ?', [member.id]);
  return { ok: true, members: await getTeamMembers() };
}

async function assignConversation(userId, assignedTo) {
  await initDb();
  const id = Number(userId);
  const existing = await getUserById(id);
  if (!existing) {
    return { ok: false, reason: 'Conversation not found' };
  }
  const cleanMember = String(assignedTo || '').trim();
  await execute('UPDATE users SET assigned_to = ? WHERE id = ?', [cleanMember, id]);
  await logActivity({
    userId: id,
    customerName: existing.name,
    shopName: existing.shop_name,
    eventType: 'assigned',
    actorName: cleanMember || 'Unassigned',
    details: cleanMember ? `Assigned chat to ${cleanMember}` : 'Cleared assignment (Unassigned)',
  });
  return { ok: true, userId: id, assignedTo: cleanMember };
}

async function isDeveloperInUse(devName) {
  await initDb();
  const assignedCount = await queryOne('SELECT COUNT(*) AS c FROM users WHERE assigned_dev = ?', [devName]);
  const chattedCount = await queryOne(
    "SELECT COUNT(*) AS c FROM messages WHERE sender_role = 'admin' AND sender_name = ?",
    [devName]
  );
  return Number(assignedCount?.c || 0) > 0 || Number(chattedCount?.c || 0) > 0;
}

async function getDeveloperMembers() {
  await initDb();
  const rows = await queryAll('SELECT id, name, email FROM developer_members ORDER BY id ASC');
  return Promise.all(rows.map(async (m) => ({ ...m, in_use: await isDeveloperInUse(m.name) })));
}

async function addDeveloperMember(name, email = '', password = '') {
  await initDb();
  const cleanName = String(name || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPass = String(password || '');
  if (!cleanName) return { ok: false, reason: 'Developer name is required.' };
  const exists = await queryOne('SELECT id FROM developer_members WHERE LOWER(name) = LOWER(?)', [cleanName]);
  if (exists) return { ok: false, reason: 'A developer with this name already exists.' };
  if (cleanEmail) {
    const emailExists = await queryOne('SELECT id FROM developer_members WHERE LOWER(email) = LOWER(?)', [cleanEmail]);
    if (emailExists) return { ok: false, reason: 'A developer with this email already exists.' };
  }

  await execute('INSERT INTO developer_members (name, email, password) VALUES (?, ?, ?)', [cleanName, cleanEmail, cleanPass]);
  const created = await queryOne('SELECT id, name, email FROM developer_members WHERE LOWER(name) = LOWER(?)', [cleanName]);
  return { ok: true, member: created, members: await getDeveloperMembers() };
}

async function authenticateDeveloperMember(email, password) {
  await initDb();
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail || !password) return null;
  const row = await queryOne("SELECT * FROM developer_members WHERE LOWER(email) = LOWER(?) AND email != ''", [cleanEmail]);
  if (!row || row.password !== String(password)) return null;
  return { id: row.id, name: row.name, email: row.email };
}

async function removeDeveloperMember(memberId) {
  await initDb();
  const member = await queryOne('SELECT id, name FROM developer_members WHERE id = ?', [Number(memberId)]);
  if (!member) return { ok: false, reason: 'Developer not found.' };

  if (await isDeveloperInUse(member.name)) {
    return {
      ok: false,
      reason: `Cannot remove "${member.name}" because they are assigned to or have replied in a conversation.`,
    };
  }

  await execute('DELETE FROM developer_members WHERE id = ?', [member.id]);
  return { ok: true, members: await getDeveloperMembers() };
}

async function assignDeveloperConversation(userId, assignedDev) {
  await initDb();
  const id = Number(userId);
  const existing = await getUserById(id);
  if (!existing) {
    return { ok: false, reason: 'Conversation not found' };
  }
  const cleanDev = String(assignedDev || '').trim();
  await execute('UPDATE users SET assigned_dev = ? WHERE id = ?', [cleanDev, id]);
  await logActivity({
    userId: id,
    customerName: existing.name,
    shopName: existing.shop_name,
    eventType: 'assigned',
    actorName: cleanDev || 'Unassigned Dev',
    details: cleanDev ? `Assigned to developer ${cleanDev}` : 'Cleared developer assignment',
  });
  return { ok: true, userId: id, assignedDev: cleanDev };
}

async function updateConversationStatus(userId, status, resolutionNote = '') {
  await initDb();
  const id = Number(userId);
  const existing = await getUserById(id);
  if (!existing) {
    return { ok: false, reason: 'Conversation not found' };
  }
  const allowed = new Set(['open', 'pending', 'resolved']);
  const cleanStatus = allowed.has(status) ? status : 'open';
  await execute('UPDATE users SET chat_status = ? WHERE id = ?', [cleanStatus, id]);
  const label = cleanStatus.charAt(0).toUpperCase() + cleanStatus.slice(1);
  const cleanNote = String(resolutionNote || '').trim();
  const details = cleanStatus === 'resolved' && cleanNote
    ? `Resolved: ${cleanNote}`
    : `Status changed to ${label}`;
  await logActivity({
    userId: id,
    customerName: existing.name,
    shopName: existing.shop_name,
    eventType: 'status',
    actorName: existing.assigned_to || 'Support Team',
    details,
  });
  return { ok: true, userId: id, chatStatus: cleanStatus };
}

async function reopenResolvedConversationIfNeeded(userId) {
  await initDb();
  const id = Number(userId);
  const existing = await getUserById(id);
  if (!existing || existing.chat_status !== 'resolved') {
    return { reopened: false, user: existing };
  }
  await execute(
    "UPDATE users SET chat_status = 'pending', assigned_to = '', assigned_dev = '', assigned_hw = '', escalated_to_dev = 0, escalation_note = '', escalated_to_hw = 0, hw_note = '', escalated_to_admin = 0, admin_note = '', dev_done_note = '', hw_done_note = '', admin_done_note = '', customer_query = '', history_note = '' WHERE id = ?",
    [id]
  );
  await logActivity({
    userId: id,
    customerName: existing.name,
    shopName: existing.shop_name,
    eventType: 'status',
    actorName: 'Customer',
    details: 'Customer replied after Resolved — reopened as Pending & Unassigned',
  });
  return { reopened: true, user: await getUserById(id) };
}

function parseDbTimestampMs(val) {
  if (!val) return NaN;
  if (val instanceof Date) return val.getTime();
  const s = String(val);
  const norm = s.includes('T') ? s : s.replace(' ', 'T') + 'Z';
  return new Date(norm).getTime();
}

function toLocalDayKey(val, tzOffsetMinutes = 330) {
  const ms = parseDbTimestampMs(val);
  if (!Number.isFinite(ms)) return 'unknown';
  const shifted = new Date(ms + Number(tzOffsetMinutes || 0) * 60000);
  return shifted.toISOString().slice(0, 10);
}

function buildRoleHistoryEntries(userLogs, {
  eventType,
  completedPhrase,
  currentName,
  isPending,
  pendingNote,
  useSnapshot,
  doneNote,
  senders,
  assignNotesMap,
}) {
  const entriesMap = new Map();
  const noteRegex = new RegExp(`^${completedPhrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\((.*?)\\)`);
  for (const l of userLogs) {
    if (l.event_type === eventType && String(l.details || '').includes(completedPhrase)) {
      const actor = String(l.actor_name || '').trim();
      if (!actor) continue;
      const noteMatch = String(l.details || '').match(noteRegex);
      entriesMap.set(actor.toLowerCase(), {
        name: actor,
        done: true,
        note: noteMatch ? noteMatch[1] : '',
        assignNote: assignNotesMap?.get(actor.toLowerCase()) || '',
      });
    }
  }
  if (isPending) {
    if (currentName) {
      entriesMap.set(currentName.toLowerCase(), {
        name: currentName,
        done: false,
        note: useSnapshot ? (pendingNote || '') : '',
        assignNote: assignNotesMap?.get(currentName.toLowerCase()) || (useSnapshot ? (pendingNote || '') : ''),
      });
    }
  } else if (currentName && !entriesMap.has(currentName.toLowerCase())) {
    const hasDoneNote = useSnapshot && Boolean(doneNote);
    if (hasDoneNote || entriesMap.size === 0) {
      entriesMap.set(currentName.toLowerCase(), {
        name: currentName,
        done: hasDoneNote,
        note: hasDoneNote ? (doneNote || '') : '',
        assignNote: assignNotesMap?.get(currentName.toLowerCase()) || '',
      });
    }
  }
  const entries = Array.from(entriesMap.values());
  const resolvedName =
    currentName ||
    (entries.length ? entries[entries.length - 1].name : '') ||
    senders[senders.length - 1] ||
    '';
  return { entries, resolvedName };
}

async function getOverallHistory({ fromIso = '', toIso = '', tzOffsetMinutes = 330 } = {}) {
  await initDb();
  const fromMs = fromIso ? new Date(fromIso).getTime() : null;
  const toMs = toIso ? new Date(toIso).getTime() : null;

  const [users, devRows, hwRows, messages, logs] = await Promise.all([
    queryAll('SELECT * FROM users ORDER BY id DESC'),
    queryAll('SELECT name FROM developer_members'),
    queryAll('SELECT name FROM hardware_members'),
    queryAll('SELECT id, user_id, sender_role, sender_name, body, msg_type, file_name, deleted_for_everyone, created_at FROM messages ORDER BY id ASC'),
    queryAll('SELECT id, user_id, event_type, actor_name, details, created_at FROM activity_logs ORDER BY id ASC'),
  ]);

  const devNames = new Set(['Developer', ...devRows.map((d) => String(d.name || '').trim()).filter(Boolean)]);
  const hwNames = new Set(['Hardware Team', 'Field Service', ...hwRows.map((h) => String(h.name || '').trim()).filter(Boolean)]);

  const hasDateRange = fromMs !== null || toMs !== null;
  const inRange = (val) => {
    if (!hasDateRange) return true;
    const ms = parseDbTimestampMs(val);
    if (!Number.isFinite(ms)) return false;
    if (fromMs !== null && ms < fromMs) return false;
    if (toMs !== null && ms > toMs) return false;
    return true;
  };

  const msgsByUser = new Map();
  const allAdminSendersByUser = new Map();
  const rangeAdminSendersByUser = new Map();
  for (const m of messages) {
    if (!allAdminSendersByUser.has(m.user_id)) allAdminSendersByUser.set(m.user_id, []);
    if (m.sender_role === 'admin' && m.sender_name) {
      allAdminSendersByUser.get(m.user_id).push(String(m.sender_name).trim());
    }
    if (!inRange(m.created_at)) continue;
    if (!msgsByUser.has(m.user_id)) msgsByUser.set(m.user_id, []);
    msgsByUser.get(m.user_id).push(m);
    if (m.sender_role === 'admin' && m.sender_name) {
      if (!rangeAdminSendersByUser.has(m.user_id)) rangeAdminSendersByUser.set(m.user_id, []);
      rangeAdminSendersByUser.get(m.user_id).push(String(m.sender_name).trim());
    }
  }

  const logsByUser = new Map();
  for (const l of logs) {
    if (!inRange(l.created_at)) continue;
    if (!logsByUser.has(l.user_id)) logsByUser.set(l.user_id, []);
    logsByUser.get(l.user_id).push(l);
  }

  const rows = [];
  for (const u of users) {
    const userRangeMsgs = msgsByUser.get(u.id) || [];
    if (userRangeMsgs.length === 0) continue;

    const allUserLogs = logsByUser.get(u.id) || [];
    const slices = [];
    if (hasDateRange) {
      slices.push({
        dayKey: null,
        rangeMsgs: userRangeMsgs,
        userLogs: allUserLogs,
        allSenders: rangeAdminSendersByUser.get(u.id) || [],
        useSnapshot: false,
      });
    } else {
      const msgsByDay = new Map();
      for (const m of userRangeMsgs) {
        const dk = toLocalDayKey(m.created_at, tzOffsetMinutes);
        if (!msgsByDay.has(dk)) msgsByDay.set(dk, []);
        msgsByDay.get(dk).push(m);
      }
      const logsByDay = new Map();
      for (const l of allUserLogs) {
        const dk = toLocalDayKey(l.created_at, tzOffsetMinutes);
        if (!logsByDay.has(dk)) logsByDay.set(dk, []);
        logsByDay.get(dk).push(l);
      }
      const singleDayUser = msgsByDay.size === 1;
      for (const [dk, dayMsgs] of msgsByDay.entries()) {
        const daySenders = [];
        for (const m of dayMsgs) {
          if (m.sender_role === 'admin' && m.sender_name) {
            daySenders.push(String(m.sender_name).trim());
          }
        }
        slices.push({
          dayKey: dk,
          rangeMsgs: dayMsgs,
          userLogs: logsByDay.get(dk) || [],
          allSenders: singleDayUser ? (allAdminSendersByUser.get(u.id) || daySenders) : daySenders,
          useSnapshot: singleDayUser,
        });
      }
    }

    for (const slice of slices) {
      const { dayKey, rangeMsgs, userLogs, allSenders, useSnapshot } = slice;

    const trivialRe = /^(hi+|hello+|hey+|ok+|okay|thanks?|thank you|gm|good morning|good afternoon|good evening)[!.\s]*$/i;
    const substantiveUserMsg = rangeMsgs.find(
      (m) => m.sender_role === 'user' && !m.deleted_for_everyone && m.body && !trivialRe.test(String(m.body).trim())
    );
    const firstUserMsg = substantiveUserMsg || rangeMsgs.find((m) => m.sender_role === 'user' && !m.deleted_for_everyone);
    const anyMsg = rangeMsgs[rangeMsgs.length - 1];
    const queryText = firstUserMsg
      ? (firstUserMsg.body || `[${firstUserMsg.msg_type}] ${firstUserMsg.file_name || ''}`.trim())
      : (anyMsg?.body || `[${anyMsg?.msg_type || 'file'}]`);

    const supportSenders = allSenders.filter((s) => !devNames.has(s) && !hwNames.has(s) && s !== 'Admin');
    const devSenders = allSenders.filter((s) => devNames.has(s));
    const hwSenders = allSenders.filter((s) => hwNames.has(s));

    let logQueryNoted = '';
    let logAssignedSupport = '';
    let logAssignedDev = '';
    let logDevEscalated = false;
    let logAssignedHw = '';
    let logHwEscalated = false;
    let logAdminRequested = false;
    const devAssignNotes = new Map();
    const hwAssignNotes = new Map();
    for (const l of userLogs) {
      const det = String(l.details || '');
      if (l.event_type === 'status' && det.startsWith('Query noted: ')) {
        logQueryNoted = det.replace(/^Query noted:\s*/, '').trim();
      } else if (l.event_type === 'assigned') {
        if (det.startsWith('Assigned chat to ')) logAssignedSupport = det.replace(/^Assigned chat to\s*/, '').trim();
        else if (det.startsWith('Assigned to developer ')) logAssignedDev = det.replace(/^Assigned to developer\s*/, '').trim();
        else if (det.startsWith('Hardware/Field assigned to ')) logAssignedHw = det.replace(/^Hardware\/Field assigned to\s*/, '').trim();
      } else if (l.event_type === 'escalated') {
        if (det.startsWith('Escalated to ')) {
          const rest = det.replace(/^Escalated to\s*/, '');
          const colonIdx = rest.indexOf(':');
          const target = (colonIdx >= 0 ? rest.slice(0, colonIdx) : rest).trim();
          const notePart = colonIdx >= 0 ? rest.slice(colonIdx + 1).trim() : '';
          logDevEscalated = true;
          if (target && target !== 'Developer' && target !== 'Developer (Open)') {
            logAssignedDev = target;
            if (notePart) devAssignNotes.set(target.toLowerCase(), notePart);
          }
        } else if (det.startsWith('Returned from Developer') || det.includes('Developer completed')) {
          logDevEscalated = false;
        }
      } else if (l.event_type === 'hardware') {
        if (det.startsWith('Sent to ')) {
          const rest = det.replace(/^Sent to\s*/, '');
          const colonIdx = rest.indexOf(':');
          const target = (colonIdx >= 0 ? rest.slice(0, colonIdx) : rest).trim();
          const notePart = colonIdx >= 0 ? rest.slice(colonIdx + 1).trim() : '';
          logHwEscalated = true;
          if (target && target !== 'Hardware & Field (Open)') {
            logAssignedHw = target;
            if (notePart) hwAssignNotes.set(target.toLowerCase(), notePart);
          }
        } else if (det.startsWith('Returned from Hardware') || det.includes('Field Service completed')) {
          logHwEscalated = false;
        }
      } else if (l.event_type === 'admin_request') {
        logAdminRequested = true;
      } else if (l.event_type === 'admin_done') {
        logAdminRequested = false;
      }
    }

    const supportMember = useSnapshot
      ? (u.assigned_to || logAssignedSupport || supportSenders[supportSenders.length - 1] || (allSenders.includes('Admin') ? 'Admin' : 'Unassigned'))
      : (logAssignedSupport || supportSenders[supportSenders.length - 1] || (allSenders.includes('Admin') ? 'Admin' : (u.assigned_to || 'Unassigned')));
    const wasEscalatedLog = userLogs.some((l) => l.event_type === 'escalated');
    const wasHwLog = userLogs.some((l) => l.event_type === 'hardware');
    const connectedToDev =
      (useSnapshot && (Number(u.escalated_to_dev) === 1 || Boolean(u.assigned_dev))) ||
      Boolean(logAssignedDev) ||
      wasEscalatedLog ||
      devSenders.length > 0;
    const connectedToHw =
      (useSnapshot && (Number(u.escalated_to_hw) === 1 || Boolean(u.assigned_hw))) ||
      Boolean(logAssignedHw) ||
      wasHwLog ||
      hwSenders.length > 0;
    const currentDev = useSnapshot
      ? String(u.assigned_dev || '').trim()
      : (logAssignedDev || devSenders[devSenders.length - 1] || '');
    const isDevCurrentlyPending = useSnapshot ? Number(u.escalated_to_dev) === 1 : logDevEscalated;
    const { entries: developerEntries, resolvedName: developerName } = buildRoleHistoryEntries(userLogs, {
      eventType: 'escalated',
      completedPhrase: 'Developer completed',
      currentName: currentDev,
      isPending: isDevCurrentlyPending,
      pendingNote: u.escalation_note,
      useSnapshot,
      doneNote: u.dev_done_note,
      senders: devSenders,
      assignNotesMap: devAssignNotes,
    });

    const hardwareTech = useSnapshot
      ? (u.assigned_hw || logAssignedHw || hwSenders[hwSenders.length - 1] || '')
      : (logAssignedHw || hwSenders[hwSenders.length - 1] || '');
    const isHwCurrentlyPending = useSnapshot ? Number(u.escalated_to_hw) === 1 : logHwEscalated;
    const { entries: hardwareEntries, resolvedName: resolvedHwTech } = buildRoleHistoryEntries(userLogs, {
      eventType: 'hardware',
      completedPhrase: 'Field Service completed',
      currentName: hardwareTech,
      isPending: isHwCurrentlyPending,
      pendingNote: u.hw_note,
      useSnapshot,
      doneNote: u.hw_done_note,
      senders: hwSenders,
      assignNotesMap: hwAssignNotes,
    });

    const resolvedLog = [...userLogs].reverse().find(
      (l) => l.event_type === 'status' && String(l.details || '').startsWith('Resolved: ')
    );
    const problemSolved = useSnapshot
      ? (u.history_note || (u.chat_status === 'resolved' && resolvedLog ? String(resolvedLog.details).replace(/^Resolved:\s*/, '') : ''))
      : (resolvedLog ? String(resolvedLog.details).replace(/^Resolved:\s*/, '') : '');

    const wasAdminDone =
      (useSnapshot && Boolean(u.admin_done_note)) ||
      userLogs.some((l) => l.event_type === 'admin_done');
    const adminStatus = (useSnapshot ? Number(u.escalated_to_admin) === 1 : logAdminRequested)
      ? 'requested'
      : (wasAdminDone ? 'solved' : '');

    const devDone =
      (useSnapshot && Boolean(u.dev_done_note)) ||
      (!isDevCurrentlyPending && developerEntries.some((d) => d.done));
    const hwDone =
      (useSnapshot && Boolean(u.hw_done_note)) ||
      (!isHwCurrentlyPending && hardwareEntries.some((h) => h.done));
    const dayChatStatus = useSnapshot
      ? (u.chat_status || 'open')
      : (resolvedLog ? 'resolved' : ((allSenders.length > 0 || userLogs.length > 0) ? 'pending' : 'open'));

    rows.push({
      user_id: u.id,
      name: u.name,
      shop_name: u.shop_name || '',
      phone: u.phone || '',
      email: u.email || '',
      first_message_at: rangeMsgs[0].created_at,
      last_message_at: rangeMsgs[rangeMsgs.length - 1].created_at,
      message_count: rangeMsgs.length,
      query: useSnapshot
        ? (u.customer_query || '')
        : (logQueryNoted || ((hasDateRange ? inRange(u.last_seen) : toLocalDayKey(u.last_seen, tzOffsetMinutes) === dayKey) ? (u.customer_query || '') : '')),
      support_member: supportMember,
      connected_to_dev: connectedToDev,
      developer_name: developerName,
      developer_entries: developerEntries,
      dev_done: devDone,
      dev_done_note: useSnapshot ? (u.dev_done_note || '') : '',
      connected_to_hw: connectedToHw,
      hardware_tech: resolvedHwTech,
      hardware_entries: hardwareEntries,
      hw_done: hwDone,
      hw_done_note: useSnapshot ? (u.hw_done_note || '') : '',
      admin_status: adminStatus,
      admin_done_note: useSnapshot ? (u.admin_done_note || '') : '',
      chat_status: dayChatStatus,
      problem_solved: problemSolved,
    });
    }
  }

  rows.sort((a, b) => parseDbTimestampMs(b.last_message_at) - parseDbTimestampMs(a.last_message_at));
  return rows;
}

async function updateHistoryRow(userId, {
  customerQuery = '',
  assignedTo = '',
  assignedDev = '',
  assignedHw = '',
  chatStatus = 'open',
  historyNote = '',
  actorName = 'Admin',
} = {}) {
  await initDb();
  const id = Number(userId);
  const existing = await getUserById(id);
  if (!existing) return { ok: false, reason: 'Conversation not found' };

  const allowed = new Set(['open', 'pending', 'resolved']);
  const cleanStatus = allowed.has(String(chatStatus || '').toLowerCase())
    ? String(chatStatus).toLowerCase()
    : 'open';
  const cleanQuery = String(customerQuery || '').trim();
  const cleanSupport = String(assignedTo || '').trim();
  const cleanDev = String(assignedDev || '').trim();
  const cleanHw = String(assignedHw || '').trim();
  const cleanNote = String(historyNote || '').trim();

  await execute(
    "UPDATE users SET customer_query = ?, assigned_to = ?, assigned_dev = ?, assigned_hw = ?, chat_status = ?, history_note = ? WHERE id = ?",
    [cleanQuery, cleanSupport, cleanDev, cleanHw, cleanStatus, cleanNote, id]
  );

  await logActivity({
    userId: id,
    customerName: existing.name,
    shopName: existing.shop_name,
    eventType: 'status',
    actorName: String(actorName || 'Admin').trim(),
    details: cleanStatus === 'resolved'
      ? `Resolved: ${cleanNote || 'Marked resolved in History'}`
      : `History edited (${cleanStatus.toUpperCase()})${cleanNote ? `: ${cleanNote}` : ''}`,
  });
  if (cleanQuery && cleanQuery !== String(existing.customer_query || '').trim()) {
    await logActivity({
      userId: id,
      customerName: existing.name,
      shopName: existing.shop_name,
      eventType: 'status',
      actorName: String(actorName || 'Admin').trim(),
      details: `Query noted: ${cleanQuery}`,
    });
  }
  if (cleanDev !== String(existing.assigned_dev || '').trim()) {
    await logActivity({
      userId: id,
      customerName: existing.name,
      shopName: existing.shop_name,
      eventType: 'assigned',
      actorName: cleanDev || 'Unassigned Dev',
      details: cleanDev ? `Assigned to developer ${cleanDev}` : 'Cleared developer assignment',
    });
  }
  if (cleanHw !== String(existing.assigned_hw || '').trim()) {
    await logActivity({
      userId: id,
      customerName: existing.name,
      shopName: existing.shop_name,
      eventType: 'assigned',
      actorName: cleanHw || 'Unassigned Tech',
      details: cleanHw ? `Hardware/Field assigned to ${cleanHw}` : 'Cleared hardware assignment',
    });
  }

  return { ok: true, userId: id };
}

async function deleteConversationForAdmin(userId) {
  await initDb();
  const id = Number(userId);
  const existing = await getUserById(id);
  if (!existing) {
    return { ok: false, reason: 'Conversation not found' };
  }

  const files = (
    await queryAll("SELECT file_url FROM messages WHERE user_id = ? AND file_url != ''", [id])
  ).map((r) => r.file_url);

  await execute('DELETE FROM messages WHERE user_id = ?', [id]);
  await execute('DELETE FROM users WHERE id = ?', [id]);
  return { ok: true, fileUrls: files };
}

async function getOrCreateVapidKeys(generateFn) {
  await initDb();
  const row = await queryOne("SELECT value FROM app_settings WHERE key = 'vapid_keys'");
  if (row && row.value) {
    try {
      return JSON.parse(row.value);
    } catch {}
  }
  const keys = generateFn();
  if (isMssql) {
    await execute(
      `MERGE dbo.app_settings AS t
       USING (SELECT 'vapid_keys' AS [key], ? AS value) AS s
       ON t.[key] = s.[key]
       WHEN MATCHED THEN UPDATE SET value = s.value
       WHEN NOT MATCHED THEN INSERT ([key], value) VALUES (s.[key], s.value);`,
      [JSON.stringify(keys)]
    );
  } else {
    await execute(
      `INSERT INTO app_settings (key, value) VALUES ('vapid_keys', ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      [JSON.stringify(keys)]
    );
  }
  return keys;
}

async function savePushSubscription(role, userId, subscription) {
  await initDb();
  const endpoint = String(subscription?.endpoint || '').trim();
  if (!endpoint) return false;
  if (isMssql) {
    await execute(
      `MERGE dbo.push_subscriptions AS t
       USING (SELECT ? AS role, ? AS user_id, ? AS endpoint, ? AS subscription_json) AS s
       ON t.endpoint = s.endpoint
       WHEN MATCHED THEN UPDATE SET role = s.role, user_id = s.user_id, subscription_json = s.subscription_json
       WHEN NOT MATCHED THEN INSERT (role, user_id, endpoint, subscription_json) VALUES (s.role, s.user_id, s.endpoint, s.subscription_json);`,
      [role, userId ? Number(userId) : null, endpoint, JSON.stringify(subscription)]
    );
  } else {
    await execute(
      `INSERT INTO push_subscriptions (role, user_id, endpoint, subscription_json)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(endpoint) DO UPDATE SET
         role = excluded.role,
         user_id = excluded.user_id,
         subscription_json = excluded.subscription_json`,
      [role, userId ? Number(userId) : null, endpoint, JSON.stringify(subscription)]
    );
  }
  return true;
}

async function getPushSubscriptions(role, userId = null) {
  await initDb();
  const rows = role === 'admin'
    ? await queryAll("SELECT endpoint, subscription_json FROM push_subscriptions WHERE role = 'admin'")
    : await queryAll("SELECT endpoint, subscription_json FROM push_subscriptions WHERE role = 'user' AND user_id = ?", [Number(userId)]);
  return rows
    .map((r) => {
      try {
        return JSON.parse(r.subscription_json);
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

async function deletePushSubscriptionByEndpoint(endpoint) {
  await initDb();
  await execute('DELETE FROM push_subscriptions WHERE endpoint = ?', [String(endpoint || '')]);
}

async function getConversationsForDeveloper() {
  const all = await getConversationsForAdmin();
  return all.filter((c) => Number(c.escalated_to_dev) === 1);
}

async function escalateConversationToDev(userId, escalated, note = '', assignedDev = '', escalatedBy = '') {
  await initDb();
  const id = Number(userId);
  const existing = await getUserById(id);
  if (!existing) {
    return { ok: false, reason: 'Conversation not found' };
  }
  const flag = escalated ? 1 : 0;
  const cleanNote = escalated ? String(note || '').trim() : '';
  const cleanDev = escalated ? String(assignedDev || existing.assigned_dev || '').trim() : '';
  const cleanBy = escalated ? String(escalatedBy || existing.assigned_to || 'Support Team').trim() : '';

  if (escalated) {
    const nextQuery = existing.customer_query || cleanNote;
    await execute(
      "UPDATE users SET escalated_to_dev = 1, escalation_note = ?, assigned_dev = ?, escalated_by = ?, dev_done_note = '', customer_query = ? WHERE id = ?",
      [cleanNote, cleanDev, cleanBy, nextQuery, id]
    );
  } else {
    await execute(
      "UPDATE users SET escalated_to_dev = 0, escalation_note = '', escalated_by = '' WHERE id = ?",
      [id]
    );
  }

  await logActivity({
    userId: id,
    customerName: existing.name,
    shopName: existing.shop_name,
    eventType: 'escalated',
    actorName: cleanBy || existing.assigned_to || 'Support Team',
    details: escalated
      ? `Escalated to ${cleanDev || 'Developer'}${cleanNote ? `: ${cleanNote}` : ''}`
      : 'Returned from Developer to Support Team',
  });
  return {
    ok: true,
    userId: id,
    escalatedToDev: flag,
    escalationNote: cleanNote,
    assignedDev: cleanDev,
    escalatedBy: cleanBy,
  };
}

async function getConversationsForHardware() {
  const all = await getConversationsForAdmin();
  return all.filter((c) => Number(c.escalated_to_hw) === 1);
}

async function isHardwareInUse(hwName) {
  await initDb();
  const assignedCount = await queryOne('SELECT COUNT(*) AS c FROM users WHERE assigned_hw = ?', [hwName]);
  const chattedCount = await queryOne(
    "SELECT COUNT(*) AS c FROM messages WHERE sender_role = 'admin' AND sender_name = ?",
    [hwName]
  );
  return Number(assignedCount?.c || 0) > 0 || Number(chattedCount?.c || 0) > 0;
}

async function getHardwareMembers() {
  await initDb();
  const rows = await queryAll('SELECT id, name, email FROM hardware_members ORDER BY id ASC');
  return Promise.all(rows.map(async (m) => ({ ...m, in_use: await isHardwareInUse(m.name) })));
}

async function addHardwareMember(name, email = '', password = '') {
  await initDb();
  const cleanName = String(name || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPass = String(password || '');
  if (!cleanName) return { ok: false, reason: 'Technician name is required.' };
  const exists = await queryOne('SELECT id FROM hardware_members WHERE LOWER(name) = LOWER(?)', [cleanName]);
  if (exists) return { ok: false, reason: 'A technician with this name already exists.' };
  if (cleanEmail) {
    const emailExists = await queryOne('SELECT id FROM hardware_members WHERE LOWER(email) = LOWER(?)', [cleanEmail]);
    if (emailExists) return { ok: false, reason: 'A technician with this email already exists.' };
  }

  await execute('INSERT INTO hardware_members (name, email, password) VALUES (?, ?, ?)', [cleanName, cleanEmail, cleanPass]);
  const created = await queryOne('SELECT id, name, email FROM hardware_members WHERE LOWER(name) = LOWER(?)', [cleanName]);
  return { ok: true, member: created, members: await getHardwareMembers() };
}

async function removeHardwareMember(memberId) {
  await initDb();
  const member = await queryOne('SELECT id, name FROM hardware_members WHERE id = ?', [Number(memberId)]);
  if (!member) return { ok: false, reason: 'Technician not found.' };
  if (await isHardwareInUse(member.name)) {
    return {
      ok: false,
      reason: `Cannot remove "${member.name}" because they are assigned to or have replied in a conversation.`,
    };
  }
  await execute('DELETE FROM hardware_members WHERE id = ?', [member.id]);
  return { ok: true, members: await getHardwareMembers() };
}

async function authenticateHardwareMember(email, password) {
  await initDb();
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail || !password) return null;
  const row = await queryOne("SELECT * FROM hardware_members WHERE LOWER(email) = LOWER(?) AND email != ''", [cleanEmail]);
  if (!row || row.password !== String(password)) return null;
  return { id: row.id, name: row.name, email: row.email };
}

async function assignHardwareConversation(userId, assignedHw) {
  await initDb();
  const id = Number(userId);
  const existing = await getUserById(id);
  if (!existing) return { ok: false, reason: 'Conversation not found' };
  const cleanHw = String(assignedHw || '').trim();
  await execute('UPDATE users SET assigned_hw = ? WHERE id = ?', [cleanHw, id]);
  await logActivity({
    userId: id,
    customerName: existing.name,
    shopName: existing.shop_name,
    eventType: 'assigned',
    actorName: cleanHw || 'Unassigned Tech',
    details: cleanHw ? `Hardware/Field assigned to ${cleanHw}` : 'Cleared hardware assignment',
  });
  return { ok: true, userId: id, assignedHw: cleanHw };
}

async function escalateConversationToHardware(userId, escalated, note = '', escalatedBy = '', assignedHw = '') {
  await initDb();
  const id = Number(userId);
  const existing = await getUserById(id);
  if (!existing) return { ok: false, reason: 'Conversation not found' };

  const flag = escalated ? 1 : 0;
  const cleanNote = escalated ? String(note || '').trim() : '';
  const cleanBy = escalated ? String(escalatedBy || existing.assigned_to || 'Support Team').trim() : '';
  const cleanHw = escalated ? String(assignedHw || '').trim() : '';

  if (escalated) {
    const nextQuery = existing.customer_query || cleanNote;
    await execute(
      "UPDATE users SET escalated_to_hw = 1, hw_note = ?, assigned_hw = ?, hw_escalated_by = ?, hw_done_note = '', customer_query = ? WHERE id = ?",
      [cleanNote, cleanHw, cleanBy, nextQuery, id]
    );
  } else {
    await execute(
      "UPDATE users SET escalated_to_hw = 0, hw_note = '', hw_escalated_by = '' WHERE id = ?",
      [id]
    );
  }

  await logActivity({
    userId: id,
    customerName: existing.name,
    shopName: existing.shop_name,
    eventType: 'hardware',
    actorName: cleanBy || existing.assigned_to || 'Support Team',
    details: escalated
      ? `Sent to ${cleanHw || 'Hardware & Field (Open)'}${cleanNote ? `: ${cleanNote}` : ''}`
      : 'Returned from Hardware & Field Service',
  });
  return {
    ok: true,
    userId: id,
    escalatedToHw: flag,
    hwNote: cleanNote,
    assignedHw: cleanHw,
    hwEscalatedBy: cleanBy,
  };
}

async function escalateConversationToAdmin(userId, escalated, note = '', escalatedBy = '') {
  await initDb();
  const id = Number(userId);
  const existing = await getUserById(id);
  if (!existing) return { ok: false, reason: 'Conversation not found' };

  const flag = escalated ? 1 : 0;
  const cleanNote = escalated ? String(note || '').trim() : '';
  const cleanBy = escalated ? String(escalatedBy || existing.assigned_to || 'Support Team').trim() : '';

  if (escalated) {
    const nextQuery = existing.customer_query || cleanNote;
    await execute(
      "UPDATE users SET escalated_to_admin = 1, admin_note = ?, admin_escalated_by = ?, admin_done_note = '', customer_query = ? WHERE id = ?",
      [cleanNote, cleanBy, nextQuery, id]
    );
  } else {
    await execute(
      "UPDATE users SET escalated_to_admin = 0, admin_note = '', admin_escalated_by = '' WHERE id = ?",
      [id]
    );
  }

  await logActivity({
    userId: id,
    customerName: existing.name,
    shopName: existing.shop_name,
    eventType: 'escalated_admin',
    actorName: cleanBy || existing.assigned_to || 'Support Team',
    details: escalated
      ? `Requested Master Admin${cleanNote ? `: ${cleanNote}` : ''}`
      : 'Recalled from Master Admin',
  });

  return {
    ok: true,
    userId: id,
    customerName: existing.name,
    shopName: existing.shop_name,
    escalatedToAdmin: flag,
    adminNote: cleanNote,
    adminEscalatedBy: cleanBy,
  };
}

async function completeAdminEscalation(userId, note, actorName = 'Admin') {
  await initDb();
  const id = Number(userId);
  const existing = await getUserById(id);
  if (!existing) return { ok: false, reason: 'Conversation not found' };
  const cleanNote = String(note || '').trim() || 'Handled by Master Admin';
  const cleanActor = String(actorName || 'Admin').trim();
  await execute(
    "UPDATE users SET escalated_to_admin = 0, admin_note = '', admin_done_note = ?, chat_status = 'pending' WHERE id = ?",
    [cleanNote, id]
  );
  await logActivity({
    userId: id,
    customerName: existing.name,
    shopName: existing.shop_name,
    eventType: 'admin_done',
    actorName: cleanActor,
    details: `Master Admin completed (${cleanNote}) — awaiting Support final Resolve`,
  });
  return {
    ok: true,
    userId: id,
    customerName: existing.name,
    shopName: existing.shop_name,
    note: cleanNote,
    actorName: cleanActor,
  };
}

async function logActivity({ userId, customerName = '', shopName = '', eventType, actorName = '', details = '' }) {
  await initDb();
  await execute(
    `INSERT INTO activity_logs (user_id, customer_name, shop_name, event_type, actor_name, details)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [Number(userId), String(customerName || ''), String(shopName || ''), String(eventType || 'info'), String(actorName || ''), String(details || '')]
  );
}

async function getActivityLogs({ userId = null, limit = 150 } = {}) {
  await initDb();
  const lim = Math.max(1, Math.min(300, Number(limit) || 150));
  if (userId) {
    return queryAll(
      isMssql
        ? `SELECT TOP ${lim} a.*, u.assigned_to AS current_assigned_to, u.chat_status AS current_status
           FROM activity_logs a
           LEFT JOIN users u ON u.id = a.user_id
           WHERE a.user_id = ?
           ORDER BY a.id DESC`
        : `SELECT a.*, u.assigned_to AS current_assigned_to, u.chat_status AS current_status
           FROM activity_logs a
           LEFT JOIN users u ON u.id = a.user_id
           WHERE a.user_id = ?
           ORDER BY a.id DESC
           LIMIT ?`,
      isMssql ? [Number(userId)] : [Number(userId), lim]
    );
  }
  return queryAll(
    isMssql
      ? `SELECT TOP ${lim} a.*, u.assigned_to AS current_assigned_to, u.chat_status AS current_status
         FROM activity_logs a
         LEFT JOIN users u ON u.id = a.user_id
         ORDER BY a.id DESC`
      : `SELECT a.*, u.assigned_to AS current_assigned_to, u.chat_status AS current_status
         FROM activity_logs a
         LEFT JOIN users u ON u.id = a.user_id
         ORDER BY a.id DESC
         LIMIT ?`,
    isMssql ? [] : [lim]
  );
}

async function completeDeveloperEscalation(userId, note = '', actorName = '') {
  await initDb();
  const id = Number(userId);
  const existing = await getUserById(id);
  if (!existing) return { ok: false, reason: 'Conversation not found' };
  const cleanNote = String(note || '').trim() || 'Fixed by Developer';
  const cleanActor = String(actorName || existing.assigned_dev || 'Developer').trim();
  await execute(
    "UPDATE users SET escalated_to_dev = 0, escalation_note = '', dev_done_note = ?, chat_status = 'pending' WHERE id = ?",
    [cleanNote, id]
  );
  await logActivity({
    userId: id,
    customerName: existing.name,
    shopName: existing.shop_name,
    eventType: 'escalated',
    actorName: cleanActor,
    details: `Developer completed (${cleanNote}) — awaiting Support final Resolve`,
  });
  return { ok: true, userId: id, note: cleanNote, actorName: cleanActor };
}

async function completeHardwareEscalation(userId, note = '', actorName = '') {
  await initDb();
  const id = Number(userId);
  const existing = await getUserById(id);
  if (!existing) return { ok: false, reason: 'Conversation not found' };
  const cleanNote = String(note || '').trim() || 'Completed by Field Service';
  const cleanActor = String(actorName || existing.assigned_hw || 'Field Service').trim();
  await execute(
    "UPDATE users SET escalated_to_hw = 0, hw_note = '', hw_done_note = ?, chat_status = 'pending' WHERE id = ?",
    [cleanNote, id]
  );
  await logActivity({
    userId: id,
    customerName: existing.name,
    shopName: existing.shop_name,
    eventType: 'hardware',
    actorName: cleanActor,
    details: `Field Service completed (${cleanNote}) — awaiting Support final Resolve`,
  });
  return { ok: true, userId: id, note: cleanNote, actorName: cleanActor };
}

async function updateCustomerQuery(userId, queryText, actorName = '') {
  await initDb();
  const id = Number(userId);
  const existing = await getUserById(id);
  if (!existing) return { ok: false, reason: 'Conversation not found' };
  const cleanQuery = String(queryText || '').trim();
  await execute('UPDATE users SET customer_query = ? WHERE id = ?', [cleanQuery, id]);
  if (cleanQuery) {
    await logActivity({
      userId: id,
      customerName: existing.name,
      shopName: existing.shop_name,
      eventType: 'status',
      actorName: actorName || existing.assigned_to || 'Support Team',
      details: `Query noted: ${cleanQuery}`,
    });
  }
  return { ok: true, userId: id, customerQuery: cleanQuery };
}

async function createTeamNotification({ title, message, senderName = '', senderRole = '', fileUrl = '', fileName = '', fileMime = '' }) {
  await initDb();
  if (isMssql) {
    return queryOne(
      `INSERT INTO team_notifications (title, message, sender_name, sender_role, file_url, file_name, file_mime)
       OUTPUT INSERTED.*
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [title, message, senderName, senderRole, fileUrl, fileName, fileMime]
    );
  }
  const sql = isPg
    ? `INSERT INTO team_notifications (title, message, sender_name, sender_role, file_url, file_name, file_mime)
       VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING *`
    : `INSERT INTO team_notifications (title, message, sender_name, sender_role, file_url, file_name, file_mime)
       VALUES (?, ?, ?, ?, ?, ?, ?)`;
  if (isPg) {
    return queryOne(sql, [title, message, senderName, senderRole, fileUrl, fileName, fileMime]);
  }
  const info = await execute(sql, [title, message, senderName, senderRole, fileUrl, fileName, fileMime]);
  return queryOne('SELECT * FROM team_notifications WHERE id = ?', [info.lastInsertRowid]);
}

async function getTeamNotifications() {
  await initDb();
  return queryAll(
    isMssql
      ? 'SELECT TOP 100 * FROM team_notifications ORDER BY id DESC'
      : 'SELECT * FROM team_notifications ORDER BY id DESC LIMIT 100'
  );
}

async function createReminder({ userId, remindAt, note, createdBy = 'Support Team', role = 'support', ownerKey = '' }) {
  await initDb();
  const id = Number(userId);
  const existing = await getUserById(id);
  if (!existing) return { ok: false, reason: 'Customer not found' };
  const cleanNote = String(note || '').trim();
  const cleanRemindAt = String(remindAt || '').trim();
  if (!cleanRemindAt) return { ok: false, reason: 'Reminder date/time is required' };
  const insertSql = isMssql
    ? `INSERT INTO reminders (user_id, customer_name, shop_name, phone, created_by, owner_key, role, remind_at, note, status)
       OUTPUT INSERTED.id
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`
    : (isPg
      ? `INSERT INTO reminders (user_id, customer_name, shop_name, phone, created_by, owner_key, role, remind_at, note, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending') RETURNING id`
      : `INSERT INTO reminders (user_id, customer_name, shop_name, phone, created_by, owner_key, role, remind_at, note, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`);
  const info = await execute(insertSql, [
    id,
    existing.name || 'Customer',
    existing.shop_name || '',
    existing.phone || '',
    String(createdBy || 'Support Team').trim(),
    String(ownerKey || '').trim(),
    String(role || 'support').trim(),
    cleanRemindAt,
    cleanNote,
  ]);
  const reminder = await queryOne('SELECT * FROM reminders WHERE id = ?', [info.lastInsertRowid]);
  await logActivity({
    userId: id,
    customerName: existing.name,
    shopName: existing.shop_name,
    eventType: 'status',
    actorName: String(createdBy || 'Support Team').trim(),
    details: `Reminder set${cleanNote ? `: ${cleanNote}` : ''}`,
  });
  return { ok: true, reminder };
}

async function getReminders(ownerKey = '') {
  await initDb();
  return queryAll(
    isMssql
      ? "SELECT TOP 200 * FROM reminders WHERE owner_key = ? ORDER BY CASE WHEN status = 'pending' THEN 0 ELSE 1 END, remind_at ASC, id DESC"
      : "SELECT * FROM reminders WHERE owner_key = ? ORDER BY CASE WHEN status = 'pending' THEN 0 ELSE 1 END, remind_at ASC, id DESC LIMIT 200",
    [String(ownerKey || '').trim()]
  );
}

async function markReminderDone(id, ownerKey = '') {
  await initDb();
  await execute("UPDATE reminders SET status = 'done' WHERE id = ? AND owner_key = ?", [Number(id), String(ownerKey || '').trim()]);
  return { ok: true, id: Number(id) };
}

async function updateStaffMemberPassword(tableName, memberId, newPassword) {
  await initDb();
  const allowed = new Set(['team_members', 'developer_members', 'hardware_members']);
  if (!allowed.has(tableName)) return { ok: false, reason: 'Invalid team table' };
  const cleanPw = String(newPassword || '');
  if (cleanPw.length < 4) return { ok: false, reason: 'Password must be at least 4 characters' };
  await execute(`UPDATE ${tableName} SET password = ? WHERE id = ?`, [cleanPw, Number(memberId)]);
  return { ok: true };
}

async function deleteReminder(id, ownerKey = '') {
  await initDb();
  await execute('DELETE FROM reminders WHERE id = ? AND owner_key = ?', [Number(id), String(ownerKey || '').trim()]);
  return { ok: true, id: Number(id) };
}

async function saveFeedback({ userId, rating, quickTags = '', comment = '' }) {
  await initDb();
  const id = Number(userId);
  const existing = await getUserById(id);
  if (!existing) return { ok: false, reason: 'Customer not found' };
  const stars = Math.max(1, Math.min(5, Math.round(Number(rating) || 5)));
  const cleanTags = String(quickTags || '').trim();
  const cleanComment = String(comment || '').trim();
  const insertSql = isMssql
    ? `INSERT INTO feedbacks (user_id, customer_name, shop_name, support_member, developer_name, hardware_tech, rating, quick_tags, comment)
       OUTPUT INSERTED.id
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    : (isPg
      ? `INSERT INTO feedbacks (user_id, customer_name, shop_name, support_member, developer_name, hardware_tech, rating, quick_tags, comment)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`
      : `INSERT INTO feedbacks (user_id, customer_name, shop_name, support_member, developer_name, hardware_tech, rating, quick_tags, comment)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const info = await execute(insertSql, [
    id,
    existing.name || 'Customer',
    existing.shop_name || '',
    existing.assigned_to || 'Unassigned',
    existing.assigned_dev || '',
    existing.assigned_hw || '',
    stars,
    cleanTags,
    cleanComment,
  ]);
  const feedback = await queryOne('SELECT * FROM feedbacks WHERE id = ?', [info.lastInsertRowid]);
  await logActivity({
    userId: id,
    customerName: existing.name,
    shopName: existing.shop_name,
    eventType: 'status',
    actorName: existing.name || 'Customer',
    details: `Feedback: ${stars}/5 Stars${cleanTags ? ` (${cleanTags})` : ''}${cleanComment ? ` — ${cleanComment}` : ''}`,
  });
  return { ok: true, feedback };
}

async function getDashboardStats({ period = 'overall' } = {}) {
  await initDb();
  const cleanPeriod = ['today', 'weekly', 'monthly'].includes(period) ? period : 'overall';
  const todayKey = toLocalDayKey(new Date(), 330);
  const cutoffMs =
    cleanPeriod === 'today'
      ? new Date(`${todayKey}T00:00:00+05:30`).getTime()
      : cleanPeriod === 'weekly'
        ? Date.now() - 7 * 24 * 60 * 60 * 1000
        : (cleanPeriod === 'monthly' ? Date.now() - 30 * 24 * 60 * 60 * 1000 : 0);

  const [users, logs, allFeedbacks, teamRows, devRows, hwRows] = await Promise.all([
    queryAll('SELECT id, assigned_to, assigned_dev, assigned_hw, chat_status, dev_done_note, hw_done_note, admin_done_note, last_seen FROM users'),
    queryAll("SELECT user_id, event_type, actor_name, details, created_at FROM activity_logs WHERE event_type IN ('status','escalated','hardware','admin_done')"),
    queryAll(isMssql ? 'SELECT TOP 200 * FROM feedbacks ORDER BY id DESC' : 'SELECT * FROM feedbacks ORDER BY id DESC LIMIT 200'),
    queryAll('SELECT name FROM team_members ORDER BY name ASC'),
    queryAll('SELECT name FROM developer_members ORDER BY name ASC'),
    queryAll('SELECT name FROM hardware_members ORDER BY name ASC'),
  ]);

  const inRange = (iso) => !cutoffMs || parseDbTimestampMs(iso) >= cutoffMs;
  const feedbacks = allFeedbacks.filter((f) => inRange(f.created_at));

  const supportMap = new Map();
  const devMap = new Map();
  const hwMap = new Map();
  for (const r of teamRows) if (r.name) supportMap.set(r.name, 0);
  for (const r of devRows) if (r.name) devMap.set(r.name, 0);
  for (const r of hwRows) if (r.name) hwMap.set(r.name, 0);
  let adminSolvedCount = 0;

  for (const u of users) {
    const uLogs = logs.filter((l) => l.user_id === u.id);
    const hasRecentActivity =
      cleanPeriod === 'overall' ||
      inRange(u.last_seen) ||
      uLogs.some((l) => inRange(l.created_at));
    if (!hasRecentActivity) continue;

    if (u.chat_status === 'resolved') {
      const sup = String(u.assigned_to || '').trim() || 'Unassigned';
      supportMap.set(sup, (supportMap.get(sup) || 0) + 1);
    }
    const solvedDevs = new Set();
    for (const l of uLogs) {
      if (
        l.event_type === 'escalated' &&
        String(l.details || '').includes('Developer completed') &&
        inRange(l.created_at)
      ) {
        const actor = String(l.actor_name || '').trim();
        if (actor && actor !== 'Developer') solvedDevs.add(actor);
      }
    }
    if (solvedDevs.size > 0) {
      for (const devName of solvedDevs) {
        devMap.set(devName, (devMap.get(devName) || 0) + 1);
      }
    } else if (Boolean(u.dev_done_note) && u.assigned_dev) {
      devMap.set(u.assigned_dev, (devMap.get(u.assigned_dev) || 0) + 1);
    }
    const solvedHw = new Set();
    for (const l of uLogs) {
      if (
        l.event_type === 'hardware' &&
        String(l.details || '').includes('Field Service completed') &&
        inRange(l.created_at)
      ) {
        const actor = String(l.actor_name || '').trim();
        if (actor && actor !== 'Field Service' && actor !== 'Hardware Team') solvedHw.add(actor);
      }
    }
    if (solvedHw.size > 0) {
      for (const hwName of solvedHw) {
        hwMap.set(hwName, (hwMap.get(hwName) || 0) + 1);
      }
    } else if (Boolean(u.hw_done_note) && u.assigned_hw) {
      hwMap.set(u.assigned_hw, (hwMap.get(u.assigned_hw) || 0) + 1);
    }
    const admSolved =
      Boolean(u.admin_done_note) ||
      uLogs.some((l) => l.event_type === 'admin_done' && inRange(l.created_at));
    if (admSolved) adminSolvedCount += 1;
  }

  const toSorted = (m) =>
    Array.from(m.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);

  const totalRatings = feedbacks.length;
  const avgRating = totalRatings
    ? Number((feedbacks.reduce((s, f) => s + Number(f.rating || 0), 0) / totalRatings).toFixed(1))
    : 0;

  const supRatingMap = new Map();
  for (const r of teamRows) {
    if (r.name) supRatingMap.set(r.name, { name: r.name, sum: 0, count: 0, fiveStars: 0 });
  }
  for (const f of feedbacks) {
    const sup = String(f.support_member || '').trim() || 'Unassigned';
    const cur = supRatingMap.get(sup) || { name: sup, sum: 0, count: 0, fiveStars: 0 };
    const r = Number(f.rating || 0);
    cur.sum += r;
    cur.count += 1;
    if (r === 5) cur.fiveStars += 1;
    supRatingMap.set(sup, cur);
  }
  const supportRatings = Array.from(supRatingMap.values())
    .map((x) => ({
      name: x.name,
      avgRating: x.count > 0 ? Number((x.sum / x.count).toFixed(1)) : 0,
      count: x.count,
      fiveStars: x.fiveStars,
    }))
    .sort((a, b) => b.avgRating - a.avgRating || b.count - a.count || a.name.localeCompare(b.name));

  return {
    solvedCounts: {
      support: toSorted(supportMap),
      developer: toSorted(devMap),
      hardware: toSorted(hwMap),
      admin: adminSolvedCount,
    },
    feedbackSummary: {
      avgRating,
      totalCount: totalRatings,
      supportRatings,
      recent: feedbacks.slice(0, 15),
    },
  };
}

async function saveUploadedFile(filename, mime, dataBase64) {
  await initDb();
  const cleanName = path.basename(String(filename || ''));
  if (!cleanName || !dataBase64) return;
  if (isMssql) {
    await execute(
      `MERGE dbo.uploaded_files AS t
       USING (SELECT ? AS filename, ? AS mime, ? AS data_base64) AS s
       ON t.filename = s.filename
       WHEN MATCHED THEN UPDATE SET mime = s.mime, data_base64 = s.data_base64
       WHEN NOT MATCHED THEN INSERT (filename, mime, data_base64) VALUES (s.filename, s.mime, s.data_base64);`,
      [cleanName, String(mime || 'application/octet-stream'), String(dataBase64)]
    );
    return;
  }
  const sql = isPg
    ? `INSERT INTO uploaded_files (filename, mime, data_base64)
       VALUES (?, ?, ?)
       ON CONFLICT (filename) DO UPDATE SET mime = excluded.mime, data_base64 = excluded.data_base64`
    : `INSERT OR REPLACE INTO uploaded_files (filename, mime, data_base64)
       VALUES (?, ?, ?)`;
  await execute(sql, [cleanName, String(mime || 'application/octet-stream'), String(dataBase64)]);
}

async function getUploadedFile(filename) {
  await initDb();
  const cleanName = path.basename(String(filename || ''));
  if (!cleanName) return null;
  return (await queryOne('SELECT filename, mime, data_base64 FROM uploaded_files WHERE filename = ?', [cleanName])) || null;
}

async function deleteUploadedFile(filename) {
  await initDb();
  const cleanName = path.basename(String(filename || ''));
  if (!cleanName) return;
  await execute('DELETE FROM uploaded_files WHERE filename = ?', [cleanName]);
}

module.exports = {
  isPg,
  isMssql,
  dbEngineLabel,
  initDb,
  upsertUser,
  updateUserLastSeen,
  getUserById,
  getUserByEmail,
  updateUserProfile,
  ensureAdminProfile,
  getAdminProfile,
  updateAdminProfile,
  saveOtp,
  verifyOtp,
  addMessage,
  getMessagesForUser,
  deleteMessageForEveryone,
  deleteConversationForAdmin,
  getTeamMembers,
  addTeamMember,
  removeTeamMember,
  assignConversation,
  updateConversationStatus,
  markMessagesRead,
  getConversationsForAdmin,
  getOrCreateVapidKeys,
  savePushSubscription,
  getPushSubscriptions,
  deletePushSubscriptionByEndpoint,
  logActivity,
  getActivityLogs,
  getConversationsForDeveloper,
  escalateConversationToDev,
  getDeveloperMembers,
  addDeveloperMember,
  removeDeveloperMember,
  assignDeveloperConversation,
  reopenResolvedConversationIfNeeded,
  getOverallHistory,
  authenticateTeamMember,
  authenticateDeveloperMember,
  getConversationsForHardware,
  getHardwareMembers,
  addHardwareMember,
  removeHardwareMember,
  authenticateHardwareMember,
  assignHardwareConversation,
  escalateConversationToHardware,
  updateCustomerQuery,
  completeDeveloperEscalation,
  completeHardwareEscalation,
  escalateConversationToAdmin,
  completeAdminEscalation,
  updateHistoryRow,
  createReminder,
  getReminders,
  markReminderDone,
  deleteReminder,
  createTeamNotification,
  getTeamNotifications,
  saveFeedback,
  getDashboardStats,
  updateStaffMemberPassword,
  saveUploadedFile,
  getUploadedFile,
  deleteUploadedFile,
};
