'use strict';

/* Лендинг NFC.KZ */

// Пример готовой визитки для hero
const sampleCard = {
  companyName: 'Design Studio ARA',
  ownerName: 'Аружан Сейтова',
  description: 'Брендинг, логотипы и полиграфия. Создаём дизайн, который работает.',
  phone: '+7 777 123 45 67',
  whatsapp: '+7 777 123 45 67',
  instagram: 'ara.design',
  telegram: 'aradesign',
  website: 'aradesign.kz',
  design: { template: 'modern', bgColor: '#ffffff', textColor: '#111827', accentColor: '#6366f1', buttonShape: 'pill', buttonStyle: 'soft', logoShape: 'square', background: 'gradient' },
};

document.addEventListener('DOMContentLoaded', () => {
  renderCard(sampleCard, document.getElementById('hero-card'));

  renderTemplateGrid();
  initReveal();
  checkAuth();
});

function renderTemplateGrid() {
  const grid = document.getElementById('tpl-grid');
  const tpls = [
    { key: 'business', label: 'Business', design: { template: 'business', bgColor: '#ffffff', textColor: '#111827', accentColor: '#111111', buttonShape: 'rounded', buttonStyle: 'filled', logoShape: 'circle', background: 'solid' } },
    { key: 'minimal', label: 'Minimal', design: { template: 'minimal', bgColor: '#fafafa', textColor: '#0a0a0a', accentColor: '#0a0a0a', buttonShape: 'rounded', buttonStyle: 'outline', logoShape: 'rounded', background: 'solid' } },
    { key: 'premium', label: 'Premium', design: { template: 'premium', bgColor: '#0d0d0d', textColor: '#f3efe4', accentColor: '#c9a227', buttonShape: 'rounded', buttonStyle: 'filled', logoShape: 'circle', background: 'gradient' } },
    { key: 'modern', label: 'Modern', design: { template: 'modern', bgColor: '#ffffff', textColor: '#111827', accentColor: '#6366f1', buttonShape: 'pill', buttonStyle: 'soft', logoShape: 'square', background: 'gradient' } },
  ];

  grid.innerHTML = '';
  tpls.forEach((t) => {
    const el = document.createElement('div');
    el.className = 'tpl-card';
    el.innerHTML = `
      <div class="tpl-thumb"></div>
      <div class="tpl-meta"><span class="name">${t.label}</span><span class="tag">Шаблон</span></div>
    `;
    const card = {
      companyName: 'Ваша компания',
      ownerName: 'Имя Фамилия',
      description: '',
      phone: '+7 700 000 00 00',
      instagram: 'company',
      design: t.design,
    };
    renderCard(card, el.querySelector('.tpl-thumb'));
    el.querySelector('.tpl-thumb').classList.add('mini-thumb');
    el.addEventListener('click', () => { window.location.href = '/app.html?template=' + t.key; });
    grid.appendChild(el);
  });
}

function initReveal() {
  const els = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('in'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    });
  }, { threshold: 0.12 });
  els.forEach((el) => io.observe(el));
}

async function checkAuth() {
  try {
    const { user } = await api('/api/auth/me');
    if (user) {
      const login = document.getElementById('nav-login');
      if (login) { login.textContent = 'Мои визитки'; login.href = '/app.html'; }
    }
  } catch (e) {
    /* не авторизован */
  }
}
