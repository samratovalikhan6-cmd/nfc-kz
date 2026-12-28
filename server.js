'use strict';

const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const express = require('express');
const multer = require('multer');

const db = require('./lib/db');
const auth = require('./lib/auth');

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 дней
const COOKIE_NAME = 'nfc_session';

const PUBLIC_DIR = path.join(__dirname, 'public');
const UPLOADS_DIR = process.env.UPLOADS_DIR || path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const DEFAULT_DESIGN = {
  template: 'business',
  bgColor: '#ffffff',
  textColor: '#111827',
  accentColor: '#111111',
  buttonShape: 'rounded',
  buttonStyle: 'filled',
  logoShape: 'circle',
  background: 'solid',
};

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));
app.use('/uploads', express.static(UPLOADS_DIR, { maxAge: '7d' }));
app.use(express.static(PUBLIC_DIR));

// ---------------------------------------------------------------------------
// Хелперы
// ---------------------------------------------------------------------------

function now() {
  return new Date().toISOString();
}

function setSessionCookie(res, token, maxAgeMs) {
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.floor(maxAgeMs / 1000)}`
  );
}

function clearSessionCookie(res) {
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
}

function getSession(req) {
  const header = req.headers.cookie || '';
  const parts = header.split(';');
  for (const part of parts) {
    const [key, ...rest] = part.trim().split('=');
    if (key === COOKIE_NAME && rest.length) {
      const token = rest.join('=');
      const row = db.prepare('SELECT * FROM sessions WHERE token = ?').get(token);
      if (!row) return null;
      if (new Date(row.expires_at).getTime() < Date.now()) {
        db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
        return null;
      }
      return row;
    }
  }
  return null;
}

function getUserById(id) {
  return db.prepare('SELECT id, email, name, is_admin, created_at FROM users WHERE id = ?').get(id);
}

function requireAuth(req, res, next) {
  const session = getSession(req);
  if (!session) return res.status(401).json({ error: 'Не авторизован' });
  const user = getUserById(session.user_id);
  if (!user) return res.status(401).json({ error: 'Пользователь не найден' });
  req.user = user;
  req.session = session;
  next();
}

function requireAdmin(req, res, next) {
  requireAuth(req, res, () => {
    if (!req.user.is_admin) return res.status(403).json({ error: 'Доступ только для администратора' });
    next();
  });
}

function createSession(userId) {
  const token = auth.newToken();
  const createdAt = now();
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();
  db.prepare('INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)')
    .run(token, userId, createdAt, expiresAt);
  return token;
}

function publicCardShape(card) {
  let design = {};
  try {
    design = JSON.parse(card.design || '{}');
  } catch {
    design = {};
  }
  return {
    slug: card.slug,
    companyName: card.company_name,
    ownerName: card.owner_name,
    description: card.description,
    logo: card.logo,
    phone: card.phone,
    whatsapp: card.whatsapp,
    instagram: card.instagram,
    tiktok: card.tiktok,
    telegram: card.telegram,
    kaspiPay: card.kaspi_pay,
    twoGis: card.two_gis,
    website: card.website,
    design,
    published: !!card.published,
    blocked: !!card.blocked,
    updatedAt: card.updated_at,
  };
}

function cardShapeForOwner(card) {
  return {
    id: card.id,
    slug: card.slug,
    company_name: card.company_name,
    owner_name: card.owner_name,
    description: card.description,
    logo: card.logo,
    phone: card.phone,
    whatsapp: card.whatsapp,
    instagram: card.instagram,
    tiktok: card.tiktok,
    telegram: card.telegram,
    kaspi_pay: card.kaspi_pay,
    two_gis: card.two_gis,
    website: card.website,
    design: safeParse(card.design),
    published: !!card.published,
    blocked: !!card.blocked,
    created_at: card.created_at,
    updated_at: card.updated_at,
  };
}

function safeParse(json) {
  try {
    return JSON.parse(json);
  } catch {
    return {};
  }
}

function makeUniqueSlug(base, excludeId) {
  const exists = db.prepare('SELECT id FROM cards WHERE slug = ?');
  const row = exists.get(base);
  if (!row || row.id === excludeId) return base;
  let i = 2;
  while (exists.get(`${base}-${i}`)) i++;
  return `${base}-${i}`;
}

// ---------------------------------------------------------------------------
// Публичная страница визитки
// ---------------------------------------------------------------------------

const cardTemplate = fs.readFileSync(path.join(PUBLIC_DIR, 'card.html'), 'utf8');

function renderCardPage(card) {
  const payload = publicCardShape(card);
  const json = JSON.stringify(payload).replace(/</g, '\\u003c');
  return cardTemplate.replace('__CARD_JSON__', json);
}

function renderMessagePage(status, title, text) {
  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} — NFC.KZ</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>
  * { box-sizing: border-box; margin: 0; }
  body { font-family: 'Inter', system-ui, sans-serif; min-height: 100vh; display: grid; place-items: center; background: #0a0a0a; color: #f5f5f5; text-align: center; padding: 24px; }
  .card { max-width: 440px; padding: 48px 40px; background: #fff; color: #111; border-radius: 24px; box-shadow: 0 30px 80px rgba(0,0,0,.4); }
  .dot { width: 56px; height: 56px; border-radius: 16px; background: #111; color: #fff; display: grid; place-items: center; font-size: 24px; font-weight: 800; margin: 0 auto 20px; }
  h1 { font-size: 22px; letter-spacing: -.02em; margin-bottom: 10px; }
  p { color: #666; font-size: 15px; line-height: 1.6; margin-bottom: 24px; }
  a { display: inline-block; background: #111; color: #fff; text-decoration: none; padding: 12px 22px; border-radius: 12px; font-weight: 600; font-size: 14px; }
</style>
</head>
<body>
  <div class="card">
    <div class="dot">NFC</div>
    <h1>${title}</h1>
    <p>${text}</p>
    <a href="/">На главную NFC.KZ</a>
  </div>
</body>
</html>`;
}

app.get('/u/:slug', (req, res) => {
  const card = db.prepare('SELECT * FROM cards WHERE slug = ?').get(req.params.slug);
  if (!card) {
    return res.status(404).send(renderMessagePage(404, 'Страница не найдена', 'Такой визитки не существует. Проверьте правильность ссылки.'));
  }
  if (card.blocked) {
    return res.status(410).send(renderMessagePage(410, 'Страница заблокирована', 'Эта визитка была заблокирована администрацией NFC.KZ.'));
  }
  if (!card.published) {
    return res.status(404).send(renderMessagePage(404, 'Страница не опубликована', 'Владелец ещё не опубликовал эту визитку.'));
  }
  res.type('html').send(renderCardPage(card));
});

// ---------------------------------------------------------------------------
// Аутентификация
// ---------------------------------------------------------------------------

app.get('/api/version', (req, res) => {
  res.json({ version: 'v4', admin: 'admin@nfc.kz / admin123' });
});

app.post('/api/auth/register', (req, res) => {
  const email = auth.normalizeEmail(req.body.email);
  const password = String(req.body.password || '');
  const name = String(req.body.name || '').trim();

  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return res.status(400).json({ error: 'Введите корректный email' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Пароль должен быть не короче 6 символов' });
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    return res.status(409).json({ error: 'Пользователь с таким email уже существует' });
  }

  const info = db.prepare(
    'INSERT INTO users (email, password_hash, name, is_admin, created_at) VALUES (?, ?, ?, 0, ?)'
  ).run(email, auth.hashPassword(password), name, now());

  const token = createSession(info.lastInsertRowid);
  setSessionCookie(res, token, SESSION_TTL_MS);
  res.status(201).json({ user: getUserById(info.lastInsertRowid) });
});

app.post('/api/auth/login', (req, res) => {
  const email = auth.normalizeEmail(req.body.email);
  const password = String(req.body.password || '');
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user || !auth.verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: 'Неверный email или пароль' });
  }
  const token = createSession(user.id);
  setSessionCookie(res, token, SESSION_TTL_MS);
  res.json({ user: getUserById(user.id) });
});

app.post('/api/auth/logout', (req, res) => {
  const session = getSession(req);
  if (session) db.prepare('DELETE FROM sessions WHERE token = ?').run(session.token);
  clearSessionCookie(res);
  res.json({ ok: true });
});

app.get('/api/auth/me', (req, res) => {
  const session = getSession(req);
  if (!session) return res.status(401).json({ error: 'Не авторизован' });
  const user = getUserById(session.user_id);
  if (!user) return res.status(401).json({ error: 'Пользователь не найден' });
  res.json({ user });
});

// ---------------------------------------------------------------------------
// Загрузка изображений
// ---------------------------------------------------------------------------

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (/^image\//.test(file.mimetype)) cb(null, true);
    else cb(new Error('Допускаются только изображения'));
  },
});

app.post('/api/upload', requireAuth, (req, res) => {
  upload.single('image')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: err.message || 'Ошибка загрузки файла' });
    }
    if (!req.file) return res.status(400).json({ error: 'Файл не получен' });
    res.json({ url: `/uploads/${req.file.filename}` });
  });
});

// ---------------------------------------------------------------------------
// Визитки (CRUD)
// ---------------------------------------------------------------------------

app.get('/api/cards', requireAuth, (req, res) => {
  const cards = db.prepare('SELECT * FROM cards WHERE user_id = ? ORDER BY updated_at DESC').all(req.user.id);
  res.json({ cards: cards.map(cardShapeForOwner) });
});

app.post('/api/cards', requireAuth, (req, res) => {
  const base = auth.slugify(req.body.company_name || req.body.owner_name || '');
  const slug = makeUniqueSlug(base);
  const t = now();
  const info = db.prepare(
    `INSERT INTO cards (user_id, slug, company_name, owner_name, description, logo, phone, whatsapp, instagram, tiktok, telegram, two_gis, website, design, published, blocked, created_at, updated_at)
     VALUES (?, ?, '', '', '', '', '', '', '', '', '', '', '', ?, 0, 0, ?, ?)`
  ).run(req.user.id, slug, JSON.stringify(DEFAULT_DESIGN), t, t);
  const card = db.prepare('SELECT * FROM cards WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json({ card: cardShapeForOwner(card) });
});

function getOwnedCard(req, res, next) {
  const card = db.prepare('SELECT * FROM cards WHERE id = ?').get(req.params.id);
  if (!card) return res.status(404).json({ error: 'Визитка не найдена' });
  if (card.user_id !== req.user.id && !req.user.is_admin) {
    return res.status(403).json({ error: 'Нет доступа к этой визитке' });
  }
  req.card = card;
  next();
}

app.get('/api/cards/:id', requireAuth, getOwnedCard, (req, res) => {
  res.json({ card: cardShapeForOwner(req.card) });
});

function applyCardUpdate(req, res) {
  const b = req.body || {};
  const card = req.card;
  const fields = [
    'company_name', 'owner_name', 'description', 'logo',
    'phone', 'whatsapp', 'instagram', 'tiktok', 'telegram', 'kaspi_pay', 'two_gis', 'website',
  ];
  const sets = [];
  const vals = [];
  for (const f of fields) {
    if (f in b) {
      sets.push(`${f} = ?`);
      vals.push(String(b[f] == null ? '' : b[f]));
    }
  }
  if (b.design && typeof b.design === 'object') {
    sets.push('design = ?');
    vals.push(JSON.stringify(b.design));
  }
  sets.push('updated_at = ?');
  vals.push(now());
  vals.push(card.id);
  db.prepare(`UPDATE cards SET ${sets.join(', ')} WHERE id = ?`).run(...vals);
  const updated = db.prepare('SELECT * FROM cards WHERE id = ?').get(card.id);
  res.json({ card: cardShapeForOwner(updated) });
}

app.put('/api/cards/:id', requireAuth, getOwnedCard, applyCardUpdate);
app.post('/api/cards/:id/save', requireAuth, getOwnedCard, applyCardUpdate);

app.post('/api/cards/:id/publish', requireAuth, getOwnedCard, (req, res) => {
  // При первой публикации формируем красивую ссылку из названия компании
  let slug = req.card.slug;
  if (!req.card.published) {
    const base = auth.slugify(req.card.company_name || req.card.owner_name || '');
    if (base && base !== 'card') {
      slug = makeUniqueSlug(base, req.card.id);
    }
  }
  db.prepare('UPDATE cards SET published = 1, slug = ?, updated_at = ? WHERE id = ?').run(slug, now(), req.card.id);
  const updated = db.prepare('SELECT * FROM cards WHERE id = ?').get(req.card.id);
  res.json({ card: cardShapeForOwner(updated) });
});

app.post('/api/cards/:id/unpublish', requireAuth, getOwnedCard, (req, res) => {
  db.prepare('UPDATE cards SET published = 0, updated_at = ? WHERE id = ?').run(now(), req.card.id);
  const updated = db.prepare('SELECT * FROM cards WHERE id = ?').get(req.card.id);
  res.json({ card: cardShapeForOwner(updated) });
});

app.delete('/api/cards/:id', requireAuth, getOwnedCard, (req, res) => {
  db.prepare('DELETE FROM cards WHERE id = ?').run(req.card.id);
  res.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Админ-панель
// ---------------------------------------------------------------------------

app.get('/api/admin/users', requireAdmin, (req, res) => {
  const users = db.prepare(`
    SELECT u.id, u.email, u.name, u.is_admin, u.created_at,
           (SELECT COUNT(*) FROM cards c WHERE c.user_id = u.id) AS cards_count
    FROM users u ORDER BY u.created_at DESC
  `).all();
  res.json({ users });
});

app.get('/api/admin/cards', requireAdmin, (req, res) => {
  const cards = db.prepare(`
    SELECT c.*, u.email AS owner_email
    FROM cards c JOIN users u ON u.id = c.user_id
    ORDER BY c.updated_at DESC
  `).all();
  res.json({ cards: cards.map((c) => ({ ...cardShapeForOwner(c), owner_email: c.owner_email })) });
});

app.post('/api/admin/cards/:id/block', requireAdmin, (req, res) => {
  const card = db.prepare('SELECT * FROM cards WHERE id = ?').get(req.params.id);
  if (!card) return res.status(404).json({ error: 'Визитка не найдена' });
  const blocked = req.body.blocked ? 1 : 0;
  db.prepare('UPDATE cards SET blocked = ?, updated_at = ? WHERE id = ?').run(blocked, now(), card.id);
  res.json({ ok: true, blocked: !!blocked });
});

app.delete('/api/admin/cards/:id', requireAdmin, (req, res) => {
  const card = db.prepare('SELECT * FROM cards WHERE id = ?').get(req.params.id);
  if (!card) return res.status(404).json({ error: 'Визитка не найдена' });
  db.prepare('DELETE FROM cards WHERE id = ?').run(card.id);
  res.json({ ok: true });
});

app.delete('/api/admin/users/:id', requireAdmin, (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!user) return res.status(404).json({ error: 'Пользователь не найден' });
  if (user.id === req.user.id) return res.status(400).json({ error: 'Нельзя удалить собственный аккаунт' });
  db.prepare('DELETE FROM users WHERE id = ?').run(user.id);
  res.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Запуск
// ---------------------------------------------------------------------------

// CLI: node server.js promote <email> — сделать пользователя администратором
if (process.argv[2] === 'promote') {
  const email = auth.normalizeEmail(process.argv[3] || '');
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user) {
    console.error('Пользователь не найден: ' + (process.argv[3] || '(пусто)'));
    process.exit(1);
  }
  db.prepare('UPDATE users SET is_admin = 1 WHERE id = ?').run(user.id);
  console.log(`Пользователь ${user.email} теперь администратор.`);
  process.exit(0);
}

// Создаём администратора по умолчанию при первом запуске.
// Гарантируем, что admin@nfc.kz всегда существует с рабочим паролем.
const adminEmail = 'admin@nfc.kz';
const adminPass = 'admin123';
const adminRow = db.prepare('SELECT * FROM users WHERE email = ?').get(adminEmail);
if (!adminRow) {
  db.prepare(
    'INSERT INTO users (email, password_hash, name, is_admin, created_at) VALUES (?, ?, ?, 1, ?)'
  ).run(adminEmail, auth.hashPassword(adminPass), 'Администратор', now());
  console.log('[NFC.KZ] Администратор создан: ' + adminEmail);
} else {
  // Поддерживаем рабочий пароль по умолчанию, чтобы вход в админку не терялся
  db.prepare('UPDATE users SET password_hash = ?, is_admin = 1 WHERE id = ?')
    .run(auth.hashPassword(adminPass), adminRow.id);
  console.log('[NFC.KZ] Пароль администратора приведён к значению по умолчанию');
}

app.listen(PORT, HOST, () => {
  console.log(`NFC.KZ запущен: http://localhost:${PORT}`);
});
