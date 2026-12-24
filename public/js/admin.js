'use strict';

let currentTab = 'users';
let users = [];
let cards = [];

document.addEventListener('DOMContentLoaded', init);

async function init() {
  document.getElementById('btn-dashboard').addEventListener('click', () => { window.location.href = '/app.html'; });
  document.getElementById('btn-logout').addEventListener('click', async () => {
    await api('/api/auth/logout', { method: 'POST' });
    window.location.href = '/';
  });

  try {
    const { user } = await api('/api/auth/me');
    if (!user.is_admin) { window.location.href = '/app.html'; return; }
  } catch (e) {
    window.location.href = '/login.html';
    return;
  }

  document.getElementById('tab-users').addEventListener('click', () => switchTab('users'));
  document.getElementById('tab-cards').addEventListener('click', () => switchTab('cards'));

  await switchTab('users');
}

async function switchTab(tab) {
  currentTab = tab;
  document.getElementById('tab-users').className = 'btn btn-' + (tab === 'users' ? 'primary' : 'ghost') + ' btn-sm';
  document.getElementById('tab-cards').className = 'btn btn-' + (tab === 'cards' ? 'primary' : 'ghost') + ' btn-sm';
  const wrap = document.getElementById('table-wrap');
  wrap.innerHTML = '<div style="padding:40px;text-align:center;color:var(--muted)">Загрузка…</div>';
  try {
    if (tab === 'users') {
      const data = await api('/api/admin/users');
      users = data.users;
      renderUsers();
    } else {
      const data = await api('/api/admin/cards');
      cards = data.cards;
      renderCards();
    }
  } catch (e) {
    wrap.innerHTML = `<div style="padding:40px;text-align:center;color:#dc2626">${escapeHtml(e.message)}</div>`;
  }
}

function renderUsers() {
  const wrap = document.getElementById('table-wrap');
  if (!users.length) {
    wrap.innerHTML = '<div style="padding:40px;text-align:center;color:var(--muted)">Пользователей нет</div>';
    return;
  }
  wrap.innerHTML = `
    <table class="data">
      <thead><tr><th>ID</th><th>Имя</th><th>Email</th><th>Роль</th><th>Визиток</th><th>Создан</th><th>Действия</th></tr></thead>
      <tbody>
        ${users.map((u) => `
          <tr>
            <td>${u.id}</td>
            <td>${escapeHtml(u.name || '—')}</td>
            <td>${escapeHtml(u.email)}</td>
            <td>${u.is_admin ? '<span class="chip" style="background:var(--black);color:#fff">Админ</span>' : '<span class="chip">Пользователь</span>'}</td>
            <td>${u.cards_count}</td>
            <td>${formatDate(u.created_at)}</td>
            <td><button class="btn btn-danger btn-sm" data-del-user="${u.id}">Удалить</button></td>
          </tr>`).join('')}
      </tbody>
    </table>`;
  wrap.querySelectorAll('[data-del-user]').forEach((b) => {
    b.addEventListener('click', () => deleteUser(Number(b.dataset.delUser)));
  });
}

function renderCards() {
  const wrap = document.getElementById('table-wrap');
  if (!cards.length) {
    wrap.innerHTML = '<div style="padding:40px;text-align:center;color:var(--muted)">Визиток нет</div>';
    return;
  }
  wrap.innerHTML = `
    <table class="data">
      <thead><tr><th>ID</th><th>Визитка</th><th>Владелец</th><th>Ссылка</th><th>Статус</th><th>Обновлена</th><th>Действия</th></tr></thead>
      <tbody>
        ${cards.map((c) => {
          const status = c.blocked ? '<span class="badge blocked">Заблокирована</span>' : (c.published ? '<span class="badge live">Опубликована</span>' : '<span class="badge draft">Черновик</span>');
          return `
            <tr>
              <td>${c.id}</td>
              <td>${escapeHtml(c.company_name || c.owner_name || 'Без названия')}</td>
              <td>${escapeHtml(c.owner_email || '—')}</td>
              <td><a href="/u/${escapeHtml(c.slug)}" target="_blank" style="text-decoration:underline;color:var(--ink)">/u/${escapeHtml(c.slug)}</a></td>
              <td>${status}</td>
              <td>${formatDate(c.updated_at)}</td>
              <td>
                <div class="mini-actions">
                  <button class="btn btn-ghost btn-sm" data-block="${c.id}">${c.blocked ? 'Разблокировать' : 'Блокировать'}</button>
                  <button class="btn btn-danger btn-sm" data-del-card="${c.id}">Удалить</button>
                </div>
              </td>
            </tr>`;
        }).join('')}
      </tbody>
    </table>`;
  wrap.querySelectorAll('[data-block]').forEach((b) => {
    b.addEventListener('click', () => toggleBlock(Number(b.dataset.block)));
  });
  wrap.querySelectorAll('[data-del-card]').forEach((b) => {
    b.addEventListener('click', () => deleteCard(Number(b.dataset.delCard)));
  });
}

async function toggleBlock(id) {
  const card = cards.find((c) => c.id === id);
  const blocked = !card.blocked;
  try {
    await api(`/api/admin/cards/${id}/block`, { method: 'POST', body: { blocked } });
    toast(blocked ? 'Визитка заблокирована' : 'Визитка разблокирована');
    switchTab('cards');
  } catch (e) { toast(e.message, 'error'); }
}

async function deleteCard(id) {
  const card = cards.find((c) => c.id === id);
  if (!confirm('Удалить визитку «' + (card.company_name || card.owner_name || 'Без названия') + '»?')) return;
  try {
    await api(`/api/admin/cards/${id}`, { method: 'DELETE' });
    toast('Визитка удалена');
    switchTab('cards');
  } catch (e) { toast(e.message, 'error'); }
}

async function deleteUser(id) {
  const user = users.find((u) => u.id === id);
  if (!confirm('Удалить пользователя ' + user.email + ' и все его визитки?')) return;
  try {
    await api(`/api/admin/users/${id}`, { method: 'DELETE' });
    toast('Пользователь удалён');
    switchTab('users');
  } catch (e) { toast(e.message, 'error'); }
}

function formatDate(iso) {
  try {
    return new Date(iso).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch { return iso; }
}
