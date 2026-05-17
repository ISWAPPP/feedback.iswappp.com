const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'feedback.db');

if (!fs.existsSync(path.dirname(DB_PATH))) {
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
}

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');

// Migrations
db.exec(`
    CREATE TABLE IF NOT EXISTS feedbacks (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        name        TEXT    NOT NULL,
        email       TEXT    NOT NULL,
        comment     TEXT    NOT NULL,
        ip          TEXT    NOT NULL,
        user_agent  TEXT,
        product     TEXT    DEFAULT 'general',
        created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS rate_limits (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        ip         TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS ip_blacklist (
        ip         TEXT PRIMARY KEY,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS products (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        name       TEXT NOT NULL,
        slug       TEXT NOT NULL UNIQUE
    );

    CREATE TABLE IF NOT EXISTS settings (
        key        TEXT PRIMARY KEY,
        value      TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_rate_limits_ip         ON rate_limits(ip);
    CREATE INDEX IF NOT EXISTS idx_rate_limits_created_at ON rate_limits(created_at);
`);

// Insert default products if empty
const productCount = db.prepare("SELECT COUNT(*) as count FROM products").get().count;
if (productCount === 0) {
    db.prepare("INSERT INTO products (name, slug) VALUES (?, ?)").run('General Feedback', 'general');
    db.prepare("INSERT INTO products (name, slug) VALUES (?, ?)").run('LILO Extension', 'lilo-extension');
}

// Ensure default admin password is set if not exists
const adminPassExists = db.prepare("SELECT COUNT(*) as count FROM settings WHERE key = 'admin_password'").get().count;
if (adminPassExists === 0) {
    db.prepare("INSERT INTO settings (key, value) VALUES ('admin_password', 'adminfeedback')").run();
}

module.exports = db;
