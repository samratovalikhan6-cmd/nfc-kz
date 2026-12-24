'use strict';

document.addEventListener('DOMContentLoaded', () => {
  const card = window.__CARD__;
  if (!card) return;
  renderCard(card, document.getElementById('card-stage'));

  const name = card.ownerName || card.companyName || 'Цифровая визитка';
  document.title = name + ' — NFC.KZ';
  const desc = card.description || name + ' — цифровая визитка NFC.KZ';
  const meta = document.querySelector('meta[name="description"]');
  if (meta) meta.setAttribute('content', desc);
});
