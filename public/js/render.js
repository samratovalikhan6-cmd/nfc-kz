'use strict';

/* ============================================================
   Рендерер цифровой визитки NFC.KZ
   Используется в конструкторе (превью) и на публичной странице.
   ============================================================ */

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

const ICONS = {
  phone: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
  whatsapp: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.4-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.06 2.88 1.21 3.08.15.2 2.09 3.2 5.07 4.49.71.3 1.26.49 1.69.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2.01-1.42.25-.7.25-1.29.17-1.42-.07-.13-.27-.2-.57-.35zM12.04 21.5a9.5 9.5 0 0 1-4.84-1.3l-.35-.2-3.6.94.96-3.5-.23-.36a9.5 9.5 0 1 1 8.06 4.42zm0-21a11.5 11.5 0 0 0-9.78 17.28L.5 24l5.86-1.54A11.5 11.5 0 1 0 12.04.5z"/></svg>',
  instagram: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>',
  tiktok: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M16.6 5.82a4.28 4.28 0 0 1-1.1-3.32h-3.1v13.26a2.62 2.62 0 0 1-2.6 2.5 2.6 2.6 0 0 1-1.3-4.86 2.6 2.6 0 0 1 2.6-.6V9.7a5.7 5.7 0 0 0-2.7.7 5.72 5.72 0 0 0 2.9 10.7 5.72 5.72 0 0 0 5.7-5.7V9.03a7.3 7.3 0 0 0 4.2 1.3V7.24a4.3 4.3 0 0 1-2.7-1.42z"/></svg>',
  telegram: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M11.94 0A12 12 0 1 0 24 12 12 12 0 0 0 11.94 0zm5.87 8.16l-2.03 9.57c-.15.68-.55.85-1.12.53l-3.1-2.28-1.5 1.44c-.17.17-.3.3-.63.3l.22-3.16 5.75-5.2c.25-.22-.05-.35-.39-.13l-7.1 4.48-3.06-.96c-.67-.21-.68-.67.14-.99l11.97-4.61c.55-.2 1.04.13.85.98z"/></svg>',
  kaspi: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2.5"/><path d="M2 10h20"/><path d="M6 15h4"/></svg>',
  map: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>',
  globe: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
};

const TEMPLATES = {
  business: { label: 'Business', accent: '#111111', bg: '#ffffff', text: '#111827', shape: 'rounded', style: 'filled', logo: 'circle', background: 'solid' },
  minimal: { label: 'Minimal', accent: '#0a0a0a', bg: '#fafafa', text: '#0a0a0a', shape: 'rounded', style: 'outline', logo: 'rounded', background: 'solid' },
  premium: { label: 'Premium', accent: '#c9a227', bg: '#0d0d0d', text: '#f3efe4', shape: 'rounded', style: 'filled', logo: 'circle', background: 'gradient' },
  modern: { label: 'Modern', accent: '#6366f1', bg: '#ffffff', text: '#111827', shape: 'pill', style: 'soft', logo: 'square', background: 'gradient' },
};

function pick(obj, a, b) {
  if (obj == null) return undefined;
  if (obj[a] !== undefined) return obj[a];
  return obj[b];
}

function normalizeCard(card) {
  card = card || {};
  const design = Object.assign({}, DEFAULT_DESIGN, card.design || {});
  return {
    companyName: pick(card, 'companyName', 'company_name') || '',
    ownerName: pick(card, 'ownerName', 'owner_name') || '',
    description: pick(card, 'description', 'description') || '',
    logo: pick(card, 'logo', 'logo') || '',
    phone: pick(card, 'phone', 'phone') || '',
    whatsapp: pick(card, 'whatsapp', 'whatsapp') || '',
    instagram: pick(card, 'instagram', 'instagram') || '',
    tiktok: pick(card, 'tiktok', 'tiktok') || '',
    telegram: pick(card, 'telegram', 'telegram') || '',
    kaspiPay: pick(card, 'kaspiPay', 'kaspi_pay') || '',
    twoGis: pick(card, 'twoGis', 'two_gis') || '',
    website: pick(card, 'website', 'website') || '',
    design,
  };
}

function hexToRgb(hex) {
  let h = String(hex || '').replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16);
  if (Number.isNaN(n) || h.length !== 6) return null;
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function luminance(hex) {
  const c = hexToRgb(hex);
  if (!c) return 0.5;
  const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
}

function contrastOn(hex) {
  return luminance(hex) > 0.55 ? '#0a0a0a' : '#ffffff';
}

function withAlpha(hex, alpha) {
  const c = hexToRgb(hex);
  if (!c) return 'rgba(10,10,10,' + alpha + ')';
  return `rgba(${c.r},${c.g},${c.b},${alpha})`;
}

function toUrl(value, base) {
  const v = String(value || '').trim();
  if (!v) return '';
  if (/^https?:\/\//i.test(v)) return v;
  return base + v;
}

function digitsOnly(v) {
  return String(v || '').replace(/[^\d]/g, '');
}

function normalizeHandle(v) {
  return String(v || '').trim().replace(/^@/, '');
}

// Telegram: принимает полную ссылку (https://t.me/...) или username/@username.
// Полная ссылка возвращается без изменений, username превращается в https://t.me/username.
function telegramUrl(v) {
  const raw = String(v == null ? '' : v).trim().replace(/\s+/g, '');
  if (!raw) return '';
  if (/^https?:\/\//i.test(raw)) return raw;

  let s = raw.replace(/^\/+/, '');
  if (/^(?:www\.)?(?:t\.me|telegram\.me|telegram\.dog)\//i.test(s)) {
    return 'https://' + s.replace(/^www\./i, '');
  }

  s = s.replace(/^@+/, '').replace(/^\/+/, '').replace(/\/+$/, '');
  if (!s) return '';
  return 'https://t.me/' + s;
}

// Instagram: принимает полную ссылку или username/@username.
// Полная ссылка возвращается без изменений, username превращается в https://www.instagram.com/username/.
function instagramUrl(v) {
  const raw = String(v == null ? '' : v).trim().replace(/\s+/g, '');
  if (!raw) return '';
  if (/^https?:\/\//i.test(raw)) return raw;

  let s = raw.replace(/^\/+/, '');
  if (/^(?:www\.|m\.)?instagram\.com\//i.test(s)) {
    s = s.replace(/^(?:www\.)?instagram\.com\//i, 'www.instagram.com/');
    return 'https://' + s;
  }
  if (/^instagr\.am\//i.test(s)) return 'https://' + s;

  s = s.replace(/^@+/, '').replace(/^\/+/, '').replace(/\/+$/, '');
  if (!s) return '';
  return 'https://www.instagram.com/' + s + '/';
}

// Kaspi Pay: ссылка на удалённую оплату из приложения Kaspi Pay.
// Полная ссылка возвращается без изменений, адрес без протокола дополняется https://.
function kaspiPayUrl(v) {
  const raw = String(v == null ? '' : v).trim().replace(/\s+/g, '');
  if (!raw) return '';
  if (/^https?:\/\//i.test(raw)) return raw;
  if (/^\/\//.test(raw)) return 'https:' + raw;
  const s = raw.replace(/^\/+/, '');
  if (/^[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:[/?#]|$)/i.test(s)) return 'https://' + s;
  return '';
}

function initials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'N';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function radiusFor(shape) {
  if (shape === 'pill') return '999px';
  if (shape === 'square') return '6px';
  return '12px';
}

function logoRadiusFor(shape) {
  if (shape === 'square') return '18px';
  if (shape === 'rounded') return '34px';
  return '50%';
}

function buildActions(card) {
  const d = card.design;
  const items = [];
  const push = (key, label, href, icon) => { if (href) items.push({ key, label, href, icon }); };

  push('phone', 'Позвонить', card.phone ? `tel:${digitsOnly(card.phone)}` : '', ICONS.phone);
  const wa = card.whatsapp || card.phone;
  push('whatsapp', 'WhatsApp', wa ? `https://wa.me/${digitsOnly(wa)}` : '', ICONS.whatsapp);
  const ig = instagramUrl(card.instagram);
  push('instagram', 'Instagram', ig, ICONS.instagram);
  const tk = normalizeHandle(card.tiktok);
  push('tiktok', 'TikTok', tk ? `https://tiktok.com/@${tk}` : '', ICONS.tiktok);
  const tg = telegramUrl(card.telegram);
  push('telegram', 'Telegram', tg, ICONS.telegram);
  const kaspi = kaspiPayUrl(card.kaspiPay);
  push('kaspiPay', 'Оплатить через Kaspi Pay', kaspi, ICONS.kaspi);
  push('twoGis', '2GIS', toUrl(card.twoGis, 'https://'), ICONS.map);
  push('website', 'Сайт', toUrl(card.website, 'https://'), ICONS.globe);

  return items;
}

function actionStyle(d) {
  const radius = radiusFor(d.buttonShape);
  const base = {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    width: '100%',
    height: '52px',
    padding: '0 18px',
    borderRadius: radius,
    fontSize: '15px',
    fontWeight: '600',
    textDecoration: 'none',
    transition: 'transform .15s ease, opacity .15s',
  };
  let style;
  if (d.buttonStyle === 'outline') {
    style = {
      background: 'transparent',
      color: d.accentColor,
      border: `1.5px solid ${d.accentColor}`,
    };
  } else if (d.buttonStyle === 'soft') {
    style = {
      background: withAlpha(d.accentColor, 0.12),
      color: d.accentColor,
      border: '1.5px solid transparent',
    };
  } else {
    style = {
      background: d.accentColor,
      color: contrastOn(d.accentColor),
      border: '1.5px solid transparent',
    };
  }
  return { ...base, ...style };
}

function renderCard(card, container) {
  const c = normalizeCard(card);
  const d = c.design;

  container.innerHTML = '';
  container.style.setProperty('--nbg', d.bgColor);
  container.style.setProperty('--ntext', d.textColor);
  container.style.setProperty('--naccent', d.accentColor);

  const bgLayer = document.createElement('div');
  bgLayer.className = 'ncard-bg';
  if (d.background === 'gradient') {
    bgLayer.style.background = `linear-gradient(165deg, ${withAlpha(d.accentColor, 0.16)} 0%, transparent 46%)`;
  }
  container.appendChild(bgLayer);

  const cardEl = document.createElement('div');
  cardEl.className = `ncard ncard-${d.template}`;
  cardEl.style.background = d.bgColor;
  cardEl.style.color = d.textColor;

  const inner = document.createElement('div');
  inner.className = 'ncard-inner';

  // --- Шапка: логотип + имя ---
  const top = document.createElement('div');
  top.className = 'ncard-top';

  const logo = document.createElement('div');
  logo.className = 'ncard-logo';
  logo.style.borderRadius = logoRadiusFor(d.logoShape);
  if (d.template === 'premium') logo.classList.add('ring');
  if (c.logo) {
    const img = document.createElement('img');
    img.src = c.logo;
    img.alt = c.companyName || c.ownerName || 'Логотип';
    img.onerror = () => { logo.innerHTML = ''; logo.textContent = initials(c.ownerName || c.companyName); logo.classList.add('initials'); };
    logo.appendChild(img);
  } else {
    logo.textContent = initials(c.ownerName || c.companyName);
    logo.classList.add('initials');
    logo.style.background = d.accentColor;
    logo.style.color = contrastOn(d.accentColor);
  }
  top.appendChild(logo);

  const titleWrap = document.createElement('div');
  titleWrap.className = 'ncard-title';
  const name = document.createElement('div');
  name.className = 'ncard-name';
  name.textContent = c.ownerName || c.companyName || 'Ваше имя';
  titleWrap.appendChild(name);

  const company = document.createElement('div');
  company.className = 'ncard-company';
  if (c.ownerName && c.companyName) {
    company.textContent = c.companyName;
  } else if (!c.ownerName && !c.companyName) {
    company.textContent = 'Название компании';
  }
  if (company.textContent) titleWrap.appendChild(company);

  top.appendChild(titleWrap);
  inner.appendChild(top);

  // --- Описание ---
  if (c.description) {
    const about = document.createElement('div');
    about.className = 'ncard-about';
    about.textContent = c.description;
    inner.appendChild(about);
  }

  // --- Кнопки-действия ---
  const actions = buildActions(c);
  if (actions.length) {
    const list = document.createElement('div');
    list.className = 'ncard-actions';
    actions.forEach((a) => {
      const link = document.createElement('a');
      link.className = 'ncard-action';
      link.href = a.href;
      link.target = '_blank';
      link.rel = 'noopener';
      link.setAttribute('data-key', a.key);
      const st = actionStyle(d);
      for (const [k, v] of Object.entries(st)) {
        if (k === 'display' || k === 'alignItems' || k === 'gap' || k === 'width' || k === 'height' || k === 'padding' || k === 'borderRadius' || k === 'fontSize' || k === 'fontWeight') {
          // handled below by class, but set inline for preview consistency
        }
        link.style[k] = v;
      }
      const ic = document.createElement('span');
      ic.className = 'ncard-action-ic';
      ic.innerHTML = a.icon;
      link.appendChild(ic);
      const txt = document.createElement('span');
      txt.textContent = a.label;
      link.appendChild(txt);
      list.appendChild(link);
    });
    inner.appendChild(list);
  }

  // --- Подпись платформы ---
  const footer = document.createElement('div');
  footer.className = 'ncard-footer';
  footer.innerHTML = '<span class="ncard-brand">NFC.KZ</span>';
  inner.appendChild(footer);

  cardEl.appendChild(inner);
  container.appendChild(cardEl);
  return container;
}

/* Статичные стили визитки (вставляются один раз) */
function ensureCardStyles() {
  if (document.getElementById('ncard-styles')) return;
  const css = `
.ncard-stage { width: 100%; max-width: 430px; }
.ncard { position: relative; width: 100%; border-radius: 26px; overflow: hidden; box-shadow: 0 24px 70px rgba(10,10,10,.22); font-family: 'Inter', system-ui, sans-serif; min-height: 460px; }
.ncard-bg { position: absolute; inset: 0; pointer-events: none; }
.ncard-inner { position: relative; z-index: 1; display: flex; flex-direction: column; gap: 26px; padding: 40px 30px 28px; align-items: center; text-align: center; }
.ncard-top { display: flex; flex-direction: column; align-items: center; gap: 16px; }
.ncard-logo { width: 92px; height: 92px; overflow: hidden; flex: none; display: grid; place-items: center; font-weight: 800; font-size: 30px; letter-spacing: -.02em; }
.ncard-logo img { width: 100%; height: 100%; object-fit: cover; }
.ncard-logo.initials { border-radius: 50%; }
.ncard-logo.ring { box-shadow: 0 0 0 3px rgba(255,255,255,.06), 0 12px 30px rgba(0,0,0,.3); }
.ncard-title { display: flex; flex-direction: column; gap: 4px; }
.ncard-name { font-size: 24px; font-weight: 800; letter-spacing: -.02em; line-height: 1.2; }
.ncard-company { font-size: 15px; opacity: .62; font-weight: 500; }
.ncard-about { font-size: 14.5px; line-height: 1.65; opacity: .78; max-width: 320px; }
.ncard-actions { display: flex; flex-direction: column; gap: 10px; width: 100%; }
.ncard-action { box-sizing: border-box; }
.ncard-action:hover { transform: translateY(-2px); }
.ncard-action-ic { display: inline-flex; flex: none; }
.ncard-footer { margin-top: 6px; }
.ncard-brand { font-size: 11px; font-weight: 700; letter-spacing: .2em; opacity: .4; text-transform: uppercase; }
.ncard-minimal { border-radius: 30px; }
.ncard-minimal .ncard-inner { padding: 44px 34px 30px; gap: 22px; }
.ncard-minimal .ncard-logo { width: 72px; height: 72px; font-size: 24px; }
.ncard-premium .ncard-inner { gap: 30px; }
.ncard-premium .ncard-name { font-size: 26px; letter-spacing: -.01em; }
.ncard-premium .ncard-logo { width: 104px; height: 104px; }
.ncard-modern .ncard-inner { gap: 26px; }
`;
  const style = document.createElement('style');
  style.id = 'ncard-styles';
  style.textContent = css;
  document.head.appendChild(style);
}
ensureCardStyles();
