// src/utils/database.js
// Setup SQLite database untuk menyimpan & cache berita

const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const DB_PATH = process.env.DB_PATH || './data/news.db';

// Pastikan folder data ada
const dbDir = path.dirname(DB_PATH);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

let db;

function getDb() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');   // Lebih cepat untuk concurrent reads
    db.pragma('foreign_keys = ON');
    setupSchema();
  }
  return db;
}

function setupSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS articles (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      guid        TEXT UNIQUE NOT NULL,
      title       TEXT NOT NULL,
      summary     TEXT,
      url         TEXT,
      source      TEXT NOT NULL,
      source_type TEXT NOT NULL DEFAULT 'rss',
      category    TEXT NOT NULL,
      image_url   TEXT,
      published_at TEXT NOT NULL,
      fetched_at  TEXT NOT NULL DEFAULT (datetime('now')),
      is_active   INTEGER NOT NULL DEFAULT 1
    );

    CREATE INDEX IF NOT EXISTS idx_articles_category   ON articles(category);
    CREATE INDEX IF NOT EXISTS idx_articles_published  ON articles(published_at DESC);
    CREATE INDEX IF NOT EXISTS idx_articles_source     ON articles(source);
    CREATE INDEX IF NOT EXISTS idx_articles_active     ON articles(is_active);

    CREATE TABLE IF NOT EXISTS fetch_logs (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      source_name TEXT NOT NULL,
      category    TEXT NOT NULL,
      status      TEXT NOT NULL,
      articles_added INTEGER DEFAULT 0,
      error_msg   TEXT,
      created_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS metadata (
      key   TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
}

// ── Artikel ────────────────────────────────────────────────────────────────

const insertArticle = (article) => {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT OR IGNORE INTO articles
      (guid, title, summary, url, source, source_type, category, image_url, published_at)
    VALUES
      (@guid, @title, @summary, @url, @source, @source_type, @category, @image_url, @published_at)
  `);
  const result = stmt.run(article);
  return result.changes > 0;
};

const insertArticlesBatch = (articles) => {
  const db = getDb();
  const insert = db.prepare(`
    INSERT OR IGNORE INTO articles
      (guid, title, summary, url, source, source_type, category, image_url, published_at)
    VALUES
      (@guid, @title, @summary, @url, @source, @source_type, @category, @image_url, @published_at)
  `);
  const insertMany = db.transaction((items) => {
    let added = 0;
    for (const item of items) {
      const r = insert.run(item);
      if (r.changes > 0) added++;
    }
    return added;
  });
  return insertMany(articles);
};

const getArticles = ({ category, limit = 20, offset = 0, source } = {}) => {
  const db = getDb();
  let sql = `SELECT * FROM articles WHERE is_active = 1`;
  const params = [];

  if (category && category !== 'semua') {
    sql += ` AND category = ?`;
    params.push(category);
  }
  if (source) {
    sql += ` AND source = ?`;
    params.push(source);
  }

  sql += ` ORDER BY published_at DESC LIMIT ? OFFSET ?`;
  params.push(limit, offset);

  return db.prepare(sql).all(...params);
};

const getLatestByCategory = (limit = 5) => {
  const db = getDb();
  const categories = ['nasional', 'ekonomi', 'teknologi', 'dunia', 'olahraga', 'kesehatan'];
  const result = {};
  for (const cat of categories) {
    result[cat] = db.prepare(`
      SELECT * FROM articles
      WHERE category = ? AND is_active = 1
      ORDER BY published_at DESC
      LIMIT ?
    `).all(cat, limit);
  }
  return result;
};

const getTotalCount = (category) => {
  const db = getDb();
  if (category && category !== 'semua') {
    return db.prepare(`SELECT COUNT(*) as cnt FROM articles WHERE category = ? AND is_active = 1`).get(category).cnt;
  }
  return db.prepare(`SELECT COUNT(*) as cnt FROM articles WHERE is_active = 1`).get().cnt;
};

const getSources = () => {
  const db = getDb();
  return db.prepare(`
    SELECT source, source_type, category, COUNT(*) as article_count,
           MAX(published_at) as latest
    FROM articles WHERE is_active = 1
    GROUP BY source ORDER BY article_count DESC
  `).all();
};

// Hapus artikel lama (lebih dari 3 hari) agar DB tidak membengkak
const pruneOldArticles = () => {
  const db = getDb();
  const result = db.prepare(`
    DELETE FROM articles
    WHERE published_at < datetime('now', '-3 days')
  `).run();
  return result.changes;
};

// Batas artikel per kategori
const enforceMaxPerCategory = (max = 50) => {
  const db = getDb();
  const cats = ['nasional', 'ekonomi', 'teknologi', 'dunia', 'olahraga', 'kesehatan'];
  for (const cat of cats) {
    db.prepare(`
      DELETE FROM articles
      WHERE category = ? AND id NOT IN (
        SELECT id FROM articles WHERE category = ? ORDER BY published_at DESC LIMIT ?
      )
    `).run(cat, cat, max);
  }
};

// ── Metadata ───────────────────────────────────────────────────────────────

const setMeta = (key, value) => {
  getDb().prepare(`
    INSERT OR REPLACE INTO metadata (key, value, updated_at)
    VALUES (?, ?, datetime('now'))
  `).run(key, String(value));
};

const getMeta = (key) => {
  const row = getDb().prepare(`SELECT value FROM metadata WHERE key = ?`).get(key);
  return row ? row.value : null;
};

// ── Fetch logs ─────────────────────────────────────────────────────────────

const logFetch = (sourceName, category, status, articlesAdded = 0, errorMsg = null) => {
  getDb().prepare(`
    INSERT INTO fetch_logs (source_name, category, status, articles_added, error_msg)
    VALUES (?, ?, ?, ?, ?)
  `).run(sourceName, category, status, articlesAdded, errorMsg);
};

const getRecentLogs = (limit = 20) => {
  return getDb().prepare(`
    SELECT * FROM fetch_logs ORDER BY created_at DESC LIMIT ?
  `).all(limit);
};

module.exports = {
  getDb,
  insertArticle,
  insertArticlesBatch,
  getArticles,
  getLatestByCategory,
  getTotalCount,
  getSources,
  pruneOldArticles,
  enforceMaxPerCategory,
  setMeta,
  getMeta,
  logFetch,
  getRecentLogs,
};
