'use strict';

/* ============================================================
   NFC.KZ — личный кабинет и конструктор визиток
   ============================================================ */

const state = {
  user: null,
  cards: [],
  cardId: null,
  editing: null,
  saveTimer: null,
  savedAt: null,
  dirty: false,
};

const FIELDS = [
  { key: 'company_name', id: 'f-company', label: 'Название компании', ph: 'ООО «Компания»', half: true },
  { key: 'owner_name', id: 'f-owner', label: 'Имя владельца', ph: 'Имя Фамилия', half: true },
  { key: 'description', id: 'f-desc', label: 'Описание компании', type: 'textarea', ph: 'Коротко о том, чем вы занимаетесь', full: true },
  { key: 'phone', id: 'f-phone', label: 'Телефон', ph: '+7 777 123 45 67', half: true },
  { key: 'whatsapp', id: 'f-whatsapp', label: 'WhatsApp', ph: '+7 777 123 45 67', half: true },
  { key: 'instagram', id: 'f-instagram', label: 'Instagram', ph: 'username', half: true },
  { key: 'tiktok', id: 'f-tiktok', label: 'TikTok', ph: 'username', half: true },
  { key: 'telegram', id: 'f-telegram', label: 'Telegram', ph: 'username', half: true },
  { key: 'kaspi_pay', id: 'f-kaspi', label: 'Kaspi Pay (ссылка для оплаты)', ph: 'https://pay.kaspi.kz/pay/…', full: true },
  { key: 'two_gis', id: 'f-2gis', label: '2GIS (ссылка)', ph: 'https://2gis.kz/…', half: true },
  { key: 'website', id: 'f-website', label: 'Веб-сайт', ph: 'https://example.kz', full: true },
];

const TEMPLATE_PRESETS = {
  business: { template: 'business', bgColor: '#ffffff', textColor: '#111827', accentColor: '#111111', buttonShape: 'rounded', buttonStyle: 'filled', logoShape: 'circle', background: 'solid' },
  minimal:  { template: 'minimal',  bgColor: '#fafafa', textColor: '#0a0a0a', accentColor: '#0a0a0a', buttonShape: 'rounded', buttonStyle: 'outline', logoShape: 'rounded', background: 'solid' },
  premium:  { template: 'premium',  bgColor: '#0d0d0d', textColor: '#f3efe4', accentColor: '#c9a227', buttonShape: 'rounded', buttonStyle: 'filled', logoShape: 'circle', background: 'gradient' },
  modern:   { template: 'modern',   bgColor: '#ffffff', textColor: '#111827', accentColor: '#6366f1', buttonShape: 'pill', buttonStyle: 'soft', logoShape: 'square', background: 'gradient' },
};

const PALETTES = [
  { name: 'Монохром', bg: '#ffffff', text: '#111827', accent: '#111111' },
  { name: 'Графит', bg: '#1b1b1f', text: '#f5f5f5', accent: '#ffffff' },
  { name: 'Премиум', bg: '#0d0d0d', text: '#f3efe4', accent: '#c9a227' },
  { name: 'Индиго', bg: '#eef2ff', text: '#111827', accent: '#6366f1' },
  { name: 'Изумруд', bg: '#ecfdf5', text: '#064e3b', accent: '#10b981' },
  { name: 'Океан', bg: '#eff6ff', text: '#0c4a6e', accent: '#0284c7' },
  { name: 'Роза', bg: '#fdf2f8', text: '#831843', accent: '#db2777' },
  { name: 'Слон', bg: '#f4f4f5', text: '#18181b', accent: '#3f3f46' },
];

const ACCENT_SWATCHES = ['#111111', '#ffffff', '#c9a227', '#6366f1', '#10b981', '#0284c7', '#db2777', '#ef4444', '#f59e0b'];

document.addEventListener('DOMContentLoaded', init);

async function init() {
  wireUserMenu();
  try {
    const { user } = await api('/api/auth/me');
    state.user = user;
    renderUser();
    await showDashboard();
  } catch (e) {
    window.location.href = '/login.html';
  }
}

/* ----------------------- Меню пользователя ----------------------- */

function renderUser() {
  const name = state.user.name || state.user.email.split('@')[0];
  document.getElementById('user-name').textContent = name;
  document.getElementById('user-avatar').textContent = (name[0] || 'N').toUpperCase();
  document.getElementById('dd-admin').hidden = !state.user.is_admin;
}

function wireUserMenu() {
  const btn = document.getElementById('user-btn');
  const dd = document.getElementById('user-dropdown');
  btn.addEventListener('click', (e) => { e.stopPropagation(); dd.classList.toggle('open'); });
  document.addEventListener('click', () => dd.classList.remove('open'));
  document.getElementById('dd-dashboard').addEventListener('click', () => goDashboard());
  document.getElementById('dd-admin').addEventListener('click', () => { window.location.href = '/admin.html'; });
  document.getElementById('dd-logout').addEventListener('click', async () => {
    await api('/api/auth/logout', { method: 'POST' });
    window.location.href = '/';
  });
}

/* ----------------------- Личный кабинет ----------------------- */

async function showDashboard() {
  const root = document.getElementById('app-root');
  let cards = [];
  try {
    const data = await api('/api/cards');
    cards = data.cards;
  } catch (e) { /* обрабатываем ниже */ }
  state.cards = cards;

  root.innerHTML = `
    <div class="container page-main">
      <div class="page-head">
        <div>
          <h1 class="h1">Мои визитки</h1>
          <div class="sub">Создавайте и редактируйте цифровые визитки</div>
        </div>
        <button class="btn btn-primary" id="btn-create">+ Создать визитку</button>
      </div>
      <div id="cards-list"></div>
    </div>
  `;
  document.getElementById('btn-create').addEventListener('click', () => createCard());
  renderCardsList();
}

function renderCardsList() {
  const list = document.getElementById('cards-list');
  if (!state.cards.length) {
    list.innerHTML = `
      <div class="empty">
        <div class="big">📇</div>
        <h3>Пока нет визиток</h3>
        <p style="margin:8px 0 20px">Создайте первую цифровую визитку — это займёт пару минут.</p>
        <button class="btn btn-primary" id="btn-create-empty">Создать визитку</button>
      </div>
    `;
    document.getElementById('btn-create-empty').addEventListener('click', () => createCard());
    return;
  }

  list.innerHTML = `<div class="cards-grid">` + state.cards.map((c) => {
    const isLive = c.published && !c.blocked;
    const badge = c.blocked
      ? '<span class="badge blocked">Заблокирована</span>'
      : (isLive ? '<span class="badge live">● Опубликована</span>' : '<span class="badge draft">Черновик</span>');
    const title = c.company_name || c.owner_name || 'Без названия';
    const sub = c.owner_name || c.company_name || '';
    return `
      <div class="card-item" data-id="${c.id}">
        <div class="card-preview"><div class="mini ncard-stage" data-preview="${c.id}"></div></div>
        <div class="card-body">
          <div class="card-title">${escapeHtml(title)}</div>
          <div class="card-sub">${escapeHtml(sub)} · ${badge}</div>
          <div class="card-actions">
            <button class="btn btn-primary btn-sm" data-act="edit">Редактировать</button>
            <button class="btn btn-ghost btn-sm" data-act="view" ${isLive ? '' : 'disabled'}>Открыть</button>
            <button class="btn btn-ghost btn-sm" data-act="copy" ${isLive ? '' : 'disabled'}>🔗</button>
            <button class="btn btn-danger btn-sm" data-act="del">Удалить</button>
          </div>
        </div>
      </div>
    `;
  }).join('') + `</div>`;

  state.cards.forEach((c) => {
    const el = list.querySelector(`[data-preview="${c.id}"]`);
    if (el) renderCard(c, el);
  });

  list.querySelectorAll('.card-item').forEach((item) => {
    const id = Number(item.dataset.id);
    const card = state.cards.find((c) => c.id === id);
    item.addEventListener('click', (e) => {
      const act = e.target.closest('[data-act]');
      if (!act) return;
      e.stopPropagation();
      const a = act.dataset.act;
      if (a === 'edit') openBuilder(card.id);
      else if (a === 'view') window.open('/u/' + card.slug, '_blank');
      else if (a === 'copy') copyCardLink(card);
      else if (a === 'del') deleteCard(card);
    });
  });
}

async function createCard() {
  const template = new URLSearchParams(window.location.search).get('template') || '';
  try {
    const { card } = await api('/api/cards', { method: 'POST', body: {} });
    if (template && TEMPLATE_PRESETS[template]) {
      card.design = { ...card.design, ...TEMPLATE_PRESETS[template] };
      await api(`/api/cards/${card.id}`, { method: 'PUT', body: { design: card.design } });
    }
    openBuilder(card.id);
  } catch (e) {
    toast(e.message, 'error');
  }
}

function copyCardLink(card) {
  const link = window.location.origin + '/u/' + card.slug;
  copyToClipboard(link).then(() => toast('Ссылка скопирована'));
}

async function deleteCard(card) {
  if (!confirm('Удалить визитку «' + (card.company_name || card.owner_name || 'Без названия') + '»? Это действие необратимо.')) return;
  try {
    await api(`/api/cards/${card.id}`, { method: 'DELETE' });
    toast('Визитка удалена');
    showDashboard();
  } catch (e) {
    toast(e.message, 'error');
  }
}

/* ----------------------- Конструктор ----------------------- */

async function openBuilder(cardId) {
  try {
    const { card } = await api(`/api/cards/${cardId}`);
    state.cardId = card.id;
    state.editing = card;
    renderBuilder();
  } catch (e) {
    toast(e.message, 'error');
  }
}

function renderBuilder() {
  const root = document.getElementById('app-root');
  const c = state.editing;
  const title = c.company_name || c.owner_name || 'Новая визитка';

  root.innerHTML = `
    <div class="builder">
      <div class="builder-panel">
        <div class="builder-head">
          <div style="display:flex;align-items:center;gap:12px;min-width:0">
            <button class="btn btn-ghost btn-sm" id="b-back" title="Назад">←</button>
            <div style="min-width:0">
              <div style="font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(title)}</div>
              <div class="save-state" id="save-state"><span class="dot"></span><span id="save-label">Все изменения сохранены</span></div>
            </div>
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex:none">
            <button class="btn btn-ghost btn-sm mobile-only" id="b-preview">👁 Предпросмотр</button>
            <button class="btn btn-ghost btn-sm" id="b-copy" ${c.published ? '' : 'hidden'}>🔗 Копировать</button>
            <button class="btn ${c.published ? 'btn-ghost' : 'btn-primary'} btn-sm" id="b-publish">${c.published ? 'Снять с публикации' : 'Опубликовать'}</button>
          </div>
        </div>

        <div class="builder-tabs">
          <button class="btab active" data-tab="info">Информация</button>
          <button class="btab" data-tab="design">Дизайн</button>
        </div>

        <div class="builder-body">
          <div id="tab-info">
            ${logoUploadHtml()}
            <div class="form-grid">
              ${FIELDS.map((f) => `
                <div class="field ${f.full ? 'full' : ''}">
                  <label for="${f.id}">${f.label}</label>
                  ${f.type === 'textarea'
                    ? `<textarea class="textarea" id="${f.id}" placeholder="${f.ph}"></textarea>`
                    : `<input class="input" id="${f.id}" type="text" placeholder="${f.ph}">`}
                </div>
              `).join('')}
            </div>
          </div>

          <div id="tab-design" hidden>
            ${designControlsHtml()}
          </div>
        </div>
      </div>

      <div class="builder-preview">
        <div style="width:340px;max-width:100%">
          <div class="ncard-stage" id="preview-stage"></div>
        </div>
      </div>
    </div>
  `;

  syncForm();
  syncDesignControls();
  renderPreview();
  wireBuilder();
}

function logoUploadHtml() {
  const c = state.editing;
  const has = !!c.logo;
  return `
    <div class="design-group">
      <div class="label">Фото или логотип</div>
      <div class="upload-zone" id="upload-zone">
        <div id="upload-empty" ${has ? 'hidden' : ''}>
          <div class="ic">🖼️</div>
          <p>Нажмите, чтобы загрузить<br>фото или логотип компании</p>
        </div>
        <div id="upload-preview-wrap" ${has ? '' : 'hidden'}>
          <div class="upload-preview">
            <img id="upload-preview-img" src="${escapeHtml(c.logo)}" alt="Логотип">
            <button class="upload-remove" id="upload-remove" title="Удалить">✕</button>
          </div>
          <p style="margin-top:8px">Нажмите, чтобы заменить</p>
        </div>
      </div>
      <input type="file" id="logo-file" accept="image/*" hidden>
    </div>
  `;
}

function designControlsHtml() {
  const d = state.editing.design;
  return `
    <div class="design-group">
      <div class="label">Шаблон</div>
      <div class="tpl-picker">
        ${Object.keys(TEMPLATE_PRESETS).map((k) => {
          const t = TEMPLATE_PRESETS[k];
          return `
            <button class="tpl-pick" data-template="${k}">
              <div class="sw" style="background:${t.bgColor};box-shadow:inset 0 0 0 1px rgba(0,0,0,.08)"></div>
              <span>${k[0].toUpperCase() + k.slice(1)}</span>
            </button>`;
        }).join('')}
      </div>
    </div>

    <div class="design-group">
      <div class="label">Цвета</div>
      ${colorRow('Фон', 'd-bg', 'd-bg-hex')}
      ${colorRow('Текст', 'd-text', 'd-text-hex')}
      ${colorRow('Кнопки', 'd-accent', 'd-accent-hex')}
      <div style="margin-top:14px">
        <div class="label" style="text-transform:none;letter-spacing:0;margin-bottom:8px">Готовые сочетания</div>
        <div id="palette-list">
          ${PALETTES.map((p) => `
            <div class="palette" data-palette="${p.name}">
              <div class="dots"><i style="background:${p.bg}"></i><i style="background:${p.accent}"></i><i style="background:${p.text}"></i></div>
              <span>${p.name}</span>
            </div>`).join('')}
        </div>
      </div>
    </div>

    <div class="design-group">
      <div class="label">Фон</div>
      <div class="seg">
        <button class="seg-btn" data-bg="solid">Сплошной</button>
        <button class="seg-btn" data-bg="gradient">Градиент</button>
      </div>
    </div>

    <div class="design-group">
      <div class="label">Форма кнопок</div>
      <div class="seg">
        <button class="seg-btn" data-shape="rounded">Скруглённые</button>
        <button class="seg-btn" data-shape="pill">Капсулы</button>
        <button class="seg-btn" data-shape="square">Квадратные</button>
      </div>
    </div>

    <div class="design-group">
      <div class="label">Стиль кнопок</div>
      <div class="seg">
        <button class="seg-btn" data-bstyle="filled">Заливка</button>
        <button class="seg-btn" data-bstyle="outline">Контур</button>
        <button class="seg-btn" data-bstyle="soft">Мягкие</button>
      </div>
    </div>

    <div class="design-group">
      <div class="label">Форма логотипа</div>
      <div class="seg">
        <button class="seg-btn" data-logo="circle">Круг</button>
        <button class="seg-btn" data-logo="rounded">Скруглённый</button>
        <button class="seg-btn" data-logo="square">Квадрат</button>
      </div>
    </div>

    <div class="design-group">
      <div class="label">Акцентные цвета</div>
      <div class="swatches">
        ${ACCENT_SWATCHES.map((s) => `<button class="swatch" data-swatch="${s}" style="background:${s}"></button>`).join('')}
      </div>
    </div>
  `;
}

function colorRow(label, inputId, hexId) {
  return `
    <div class="color-row">
      <label>${label}</label>
      <input type="color" class="color-input" id="${inputId}">
      <span class="color-hex" id="${hexId}"></span>
    </div>`;
}

function syncForm() {
  const c = state.editing;
  FIELDS.forEach((f) => {
    const el = document.getElementById(f.id);
    if (el) el.value = c[f.key] || '';
  });
}

function syncDesignControls() {
  const d = state.editing.design;
  document.querySelectorAll('.tpl-pick').forEach((b) => b.classList.toggle('active', b.dataset.template === d.template));
  document.getElementById('d-bg').value = d.bgColor;
  document.getElementById('d-bg-hex').textContent = d.bgColor;
  document.getElementById('d-text').value = d.textColor;
  document.getElementById('d-text-hex').textContent = d.textColor;
  document.getElementById('d-accent').value = d.accentColor;
  document.getElementById('d-accent-hex').textContent = d.accentColor;
  document.querySelectorAll('[data-bg]').forEach((b) => b.classList.toggle('active', b.dataset.bg === d.background));
  document.querySelectorAll('[data-shape]').forEach((b) => b.classList.toggle('active', b.dataset.shape === d.buttonShape));
  document.querySelectorAll('[data-bstyle]').forEach((b) => b.classList.toggle('active', b.dataset.bstyle === d.buttonStyle));
  document.querySelectorAll('[data-logo]').forEach((b) => b.classList.toggle('active', b.dataset.logo === d.logoShape));
  document.querySelectorAll('[data-palette]').forEach((b) => {
    const p = PALETTES.find((x) => x.name === b.dataset.palette);
    const active = p && p.bg === d.bgColor && p.text === d.textColor && p.accent === d.accentColor;
    b.classList.toggle('active', active);
  });
}

function renderPreview() {
  const stage = document.getElementById('preview-stage');
  if (stage) renderCard(state.editing, stage);
  const overlay = document.getElementById('preview-overlay');
  if (overlay && !overlay.hidden) {
    renderCard(state.editing, document.getElementById('preview-overlay-stage'));
  }
}

/* ----------------------- События конструктора ----------------------- */

function wireBuilder() {
  // Назад
  document.getElementById('b-back').addEventListener('click', () => goDashboard());

  // Табы
  document.querySelectorAll('.btab').forEach((t) => {
    t.addEventListener('click', () => {
      document.querySelectorAll('.btab').forEach((x) => x.classList.remove('active'));
      t.classList.add('active');
      document.getElementById('tab-info').hidden = t.dataset.tab !== 'info';
      document.getElementById('tab-design').hidden = t.dataset.tab !== 'design';
    });
  });

  // Поля информации
  FIELDS.forEach((f) => {
    const el = document.getElementById(f.id);
    el.addEventListener('input', () => {
      state.editing[f.key] = el.value;
      renderPreview();
      scheduleSave();
    });
  });

  // Загрузка логотипа
  wireLogoUpload();

  // Публикация / копирование / предпросмотр
  document.getElementById('b-publish').addEventListener('click', () => togglePublish());
  document.getElementById('b-copy').addEventListener('click', () => copyCardLink(state.editing));
  document.getElementById('b-preview').addEventListener('click', openPreviewOverlay);

  // Шаблоны
  document.querySelectorAll('.tpl-pick').forEach((b) => {
    b.addEventListener('click', () => {
      state.editing.design = { ...state.editing.design, ...TEMPLATE_PRESETS[b.dataset.template] };
      syncDesignControls();
      renderPreview();
      scheduleSave();
    });
  });

  // Цвета
  const bindColor = (inputId, hexId, key) => {
    const input = document.getElementById(inputId);
    input.addEventListener('input', () => {
      state.editing.design[key] = input.value;
      document.getElementById(hexId).textContent = input.value;
      syncDesignControls();
      renderPreview();
      scheduleSave();
    });
  };
  bindColor('d-bg', 'd-bg-hex', 'bgColor');
  bindColor('d-text', 'd-text-hex', 'textColor');
  bindColor('d-accent', 'd-accent-hex', 'accentColor');

  // Палитры
  document.querySelectorAll('[data-palette]').forEach((b) => {
    b.addEventListener('click', () => {
      const p = PALETTES.find((x) => x.name === b.dataset.palette);
      Object.assign(state.editing.design, { bgColor: p.bg, textColor: p.text, accentColor: p.accent });
      syncDesignControls();
      renderPreview();
      scheduleSave();
    });
  });

  // Свотчи акцента
  document.querySelectorAll('[data-swatch]').forEach((b) => {
    b.addEventListener('click', () => {
      state.editing.design.accentColor = b.dataset.swatch;
      syncDesignControls();
      renderPreview();
      scheduleSave();
    });
  });

  // Сегменты
  const bindSeg = (attr, key) => {
    document.querySelectorAll(`[data-${attr}]`).forEach((b) => {
      b.addEventListener('click', () => {
        state.editing.design[key] = b.dataset[attr];
        syncDesignControls();
        renderPreview();
        scheduleSave();
      });
    });
  };
  bindSeg('bg', 'background');
  bindSeg('shape', 'buttonShape');
  bindSeg('bstyle', 'buttonStyle');
  bindSeg('logo', 'logoShape');
}

function wireLogoUpload() {
  const zone = document.getElementById('upload-zone');
  const input = document.getElementById('logo-file');
  const remove = document.getElementById('upload-remove');

  zone.addEventListener('click', () => input.click());
  ['dragover', 'dragenter'].forEach((ev) => zone.addEventListener(ev, (e) => { e.preventDefault(); zone.classList.add('drag'); }));
  ['dragleave', 'drop'].forEach((ev) => zone.addEventListener(ev, (e) => { e.preventDefault(); zone.classList.remove('drag'); }));
  zone.addEventListener('drop', (e) => {
    if (e.dataTransfer.files.length) uploadLogo(e.dataTransfer.files[0]);
  });

  input.addEventListener('change', () => {
    if (input.files.length) uploadLogo(input.files[0]);
  });

  if (remove) remove.addEventListener('click', (e) => {
    e.stopPropagation();
    state.editing.logo = '';
    renderBuilder();
    scheduleSave();
  });
}

async function uploadLogo(file) {
  if (!file) return;
  if (!/^image\//.test(file.type)) { toast('Можно загружать только изображения', 'error'); return; }
  const fd = new FormData();
  fd.append('image', file);
  try {
    const { url } = await api('/api/upload', { method: 'POST', body: fd });
    state.editing.logo = url;
    renderBuilder();
    scheduleSave();
    toast('Изображение загружено');
  } catch (e) {
    toast(e.message, 'error');
  }
}

function openPreviewOverlay() {
  const overlay = document.getElementById('preview-overlay');
  overlay.hidden = false;
  renderCard(state.editing, document.getElementById('preview-overlay-stage'));
  document.getElementById('preview-close').addEventListener('click', () => { overlay.hidden = true; });
}

/* ----------------------- Сохранение ----------------------- */

function setSaveState(status, label) {
  const el = document.getElementById('save-state');
  if (!el) return;
  el.className = 'save-state ' + status;
  document.getElementById('save-label').textContent = label;
}

function scheduleSave() {
  state.dirty = true;
  setSaveState('saving', 'Сохранение…');
  clearTimeout(state.saveTimer);
  state.saveTimer = setTimeout(doSave, 700);
}

async function doSave() {
  const cardId = state.cardId;
  const body = {};
  FIELDS.forEach((f) => { body[f.key] = state.editing[f.key] || ''; });
  body.logo = state.editing.logo || '';
  body.design = state.editing.design;
  try {
    const { card } = await api(`/api/cards/${cardId}`, { method: 'PUT', body });
    state.editing = card;
    state.dirty = false;
    setSaveState('saved', 'Все изменения сохранены');
  } catch (e) {
    setSaveState('saving', 'Ошибка сохранения');
    toast(e.message, 'error');
  }
}

async function togglePublish() {
  await doSave();
  const c = state.editing;
  try {
    const url = c.published ? `/api/cards/${c.id}/unpublish` : `/api/cards/${c.id}/publish`;
    const { card } = await api(url, { method: 'POST' });
    state.editing = card;
    toast(card.published ? 'Визитка опубликована!' : 'Публикация снята');
    if (card.published) {
      const link = window.location.origin + '/u/' + card.slug;
      await copyToClipboard(link);
      toast('Ссылка скопирована: ' + link);
    }
    renderBuilder();
  } catch (e) {
    toast(e.message, 'error');
  }
}

// Перед уходом со страницы — сохранить незавершённые изменения
async function goDashboard() {
  if (state.editing && state.dirty) {
    clearTimeout(state.saveTimer);
    await doSave();
  }
  await showDashboard();
}

window.addEventListener('beforeunload', () => {
  if (state.editing && state.dirty) {
    const body = JSON.stringify({
      company_name: state.editing.company_name,
      owner_name: state.editing.owner_name,
      description: state.editing.description,
      logo: state.editing.logo,
      phone: state.editing.phone,
      whatsapp: state.editing.whatsapp,
      instagram: state.editing.instagram,
      tiktok: state.editing.tiktok,
      telegram: state.editing.telegram,
      kaspi_pay: state.editing.kaspi_pay,
      two_gis: state.editing.two_gis,
      website: state.editing.website,
      design: state.editing.design,
    });
    navigator.sendBeacon(`/api/cards/${state.cardId}/save`, new Blob([body], { type: 'application/json' }));
  }
});
