'use strict';

const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const fs = require('fs');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new DatabaseSync(path.join(DATA_DIR, 'nfc.db'));

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    email         TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    name          TEXT NOT NULL DEFAULT '',
    is_admin      INTEGER NOT NULL DEFAULT 0,
    created_at    TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS cards (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id      INTEGER NOT NULL,
    slug         TEXT NOT NULL UNIQUE,
    company_name TEXT NOT NULL DEFAULT '',
    owner_name   TEXT NOT NULL DEFAULT '',
    description  TEXT NOT NULL DEFAULT '',
    logo         TEXT NOT NULL DEFAULT '',
    phone        TEXT NOT NULL DEFAULT '',
    whatsapp     TEXT NOT NULL DEFAULT '',
    instagram    TEXT NOT NULL DEFAULT '',
    tiktok       TEXT NOT NULL DEFAULT '',
    telegram     TEXT NOT NULL DEFAULT '',
    kaspi_pay    TEXT NOT NULL DEFAULT '',
    two_gis      TEXT NOT NULL DEFAULT '',
    website      TEXT NOT NULL DEFAULT '',
    design       TEXT NOT NULL DEFAULT '{}',
    published    INTEGER NOT NULL DEFAULT 0,
    blocked      INTEGER NOT NULL DEFAULT 0,
    created_at   TEXT NOT NULL,
    updated_at   TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token      TEXT PRIMARY KEY,
    user_id    INTEGER NOT NULL,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_cards_user ON cards(user_id);
  CREATE INDEX IF NOT EXISTS idx_cards_slug ON cards(slug);
`);

// Миграция для уже существующих баз: добавляем колонку Kaspi Pay при необходимости
const cardColumns = db.prepare('PRAGMA table_info(cards)').all();
if (!cardColumns.some((c) => c.name === 'kaspi_pay')) {
  db.exec("ALTER TABLE cards ADD COLUMN kaspi_pay TEXT NOT NULL DEFAULT ''");
}

module.exports = db;
