'use strict';

const BASE = 'http://localhost:3000';
let pass = 0, fail = 0;

function assert(cond, msg) {
  if (cond) { pass++; console.log('  ✓ ' + msg); }
  else { fail++; console.log('  ✗ ' + msg); }
}

function makeClient() {
  let cookie = '';
  return {
    async req(method, path, body) {
      const headers = {};
      if (body !== undefined) headers['Content-Type'] = 'application/json';
      if (cookie) headers['Cookie'] = cookie;
      const res = await fetch(BASE + path, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      const setCookie = res.headers.get('set-cookie');
      if (setCookie) cookie = setCookie.split(';')[0];
      const text = await res.text();
      let data = null;
      try { data = text ? JSON.parse(text) : null; } catch { data = text; }
      return { status: res.status, data };
    },
  };
}

(async () => {
  console.log('=== Тест 1: Лендинг ===');
  const landing = await fetch(BASE + '/');
  assert(landing.status === 200 && (await landing.text()).includes('одном касании'), 'Главная страница отдаёт 200 и содержит заголовок');

  console.log('=== Тест 2: Регистрация и авторизация ===');
  const c = makeClient();
  let r = await c.req('POST', '/api/auth/register', { email: 'test@example.com', password: 'secret123', name: 'Тест' });
  assert(r.status === 201 && r.data.user, 'Регистрация создаёт пользователя');
  r = await c.req('GET', '/api/auth/me');
  assert(r.status === 200 && r.data.user.email === 'test@example.com', 'Сессия активна после регистрации');
  r = await c.req('POST', '/api/auth/register', { email: 'test@example.com', password: 'secret123' });
  assert(r.status === 409, 'Повторная регистрация отклоняется (409)');
  r = await c.req('POST', '/api/auth/login', { email: 'test@example.com', password: 'wrong' });
  assert(r.status === 401, 'Неверный пароль отклоняется (401)');

  console.log('=== Тест 3: Создание и редактирование визитки ===');
  r = await c.req('POST', '/api/cards', {});
  assert(r.status === 201 && r.data.card && r.data.card.slug, 'Визитка создаётся с уникальным slug: ' + r.data.card.slug);
  const cardId = r.data.card.id;
  const slug = r.data.card.slug;

  r = await c.req('PUT', `/api/cards/${cardId}`, {
    company_name: 'Кофейня Арабика',
    owner_name: 'Иван Петров',
    description: 'Лучший кофе в городе',
    phone: '+7 777 123 45 67',
    whatsapp: '+7 777 123 45 67',
    instagram: 'arabika.coffee',
    tiktok: 'arabika',
    telegram: 'arabika',
    kaspi_pay: 'https://pay.kaspi.kz/pay/test123',
    two_gis: 'https://2gis.kz/almaty',
    website: 'https://arabika.kz',
    design: { template: 'modern', bgColor: '#ffffff', textColor: '#111827', accentColor: '#6366f1', buttonShape: 'pill', buttonStyle: 'soft', logoShape: 'square', background: 'gradient' },
  });
  assert(r.status === 200 && r.data.card.company_name === 'Кофейня Арабика', 'Данные визитки сохраняются');
  assert(r.data.card.design.template === 'modern', 'Дизайн сохраняется');
  assert(r.data.card.kaspi_pay === 'https://pay.kaspi.kz/pay/test123', 'Ссылка Kaspi Pay сохраняется');

  r = await c.req('GET', '/api/cards');
  assert(r.status === 200 && r.data.cards.length === 1, 'Список визиток содержит одну карточку');

  console.log('=== Тест 4: Публикация ===');
  r = await c.req('GET', `/u/${slug}`);
  assert(r.status === 404, 'Неопубликованная визитка недоступна (404)');
  r = await c.req('POST', `/api/cards/${cardId}/publish`);
  assert(r.status === 200 && r.data.card.published, 'Публикация проходит');
  const liveSlug = r.data.card.slug;
  assert(liveSlug === 'kofeynya-arabika', 'Ссылка формируется из названия компании (kofeynya-arabika), получено: ' + liveSlug);
  r = await c.req('GET', `/u/${liveSlug}`);
  assert(r.status === 200 && String(r.data).includes('Кофейня Арабика'), 'Опубликованная страница содержит данные компании');
  assert(String(r.data).includes('modern'), 'Публичная страница содержит дизайн');
  assert(String(r.data).includes('https://pay.kaspi.kz/pay/test123'), 'Публичная страница содержит ссылку Kaspi Pay');

  console.log('=== Тест 5: Стабильность ссылки при изменении ===');
  r = await c.req('PUT', `/api/cards/${cardId}`, { company_name: 'Кофейня Арабика 2.0' });
  assert(r.data.card.slug === liveSlug, 'Ссылка (slug) не меняется после изменений');

  console.log('=== Тест 6: Админ-панель ===');
  const admin = makeClient();
  r = await admin.req('POST', '/api/auth/login', { email: 'admin@nfc.kz', password: 'admin123' });
  assert(r.status === 200 && r.data.user.is_admin, 'Админ авторизуется');
  r = await admin.req('GET', '/api/admin/users');
  assert(r.status === 200 && Array.isArray(r.data.users) && r.data.users.length >= 2, 'Админ видит пользователей');
  r = await admin.req('GET', '/api/admin/cards');
  assert(r.status === 200 && r.data.cards.length >= 1, 'Админ видит все визитки');

  r = await admin.req('POST', `/api/admin/cards/${cardId}/block`, { blocked: true });
  assert(r.status === 200 && r.data.blocked, 'Админ блокирует визитку');
  r = await c.req('GET', `/u/${liveSlug}`);
  assert(r.status === 410, 'Заблокированная страница отдаёт 410');
  r = await admin.req('POST', `/api/admin/cards/${cardId}/block`, { blocked: false });
  assert(r.status === 200 && !r.data.blocked, 'Админ разблокирует визитку');
  r = await c.req('GET', `/u/${liveSlug}`);
  assert(r.status === 200, 'Страница снова доступна');

  console.log('=== Тест 7: Права доступа ===');
  r = await c.req('GET', '/api/admin/users');
  assert(r.status === 403, 'Обычный пользователь не имеет доступа к админ-панели (403)');

  console.log('=== Тест 8: Очистка (удаление) ===');
  const userId = r = (await admin.req('GET', '/api/admin/users')).data.users.find(u => u.email === 'test@example.com');
  r = await admin.req('DELETE', `/api/admin/users/${userId.id}`);
  assert(r.status === 200, 'Админ удаляет тестового пользователя (и его визитки)');
  r = await c.req('GET', `/u/${liveSlug}`);
  assert(r.status === 404, 'После удаления страница недоступна (404)');

  console.log(`\nРезультат: ${pass} прошло, ${fail} не прошло`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('Ошибка теста:', e); process.exit(1); });
