'use strict';

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('auth-form');
  const tabs = document.querySelectorAll('.auth-tab');
  const nameField = document.getElementById('name-field');
  const submitBtn = document.getElementById('submit-btn');
  const errorEl = document.getElementById('form-error');
  const switchHint = document.getElementById('switch-hint');
  const switchLink = document.getElementById('switch-link');
  let mode = 'login';

  function setMode(m) {
    mode = m;
    tabs.forEach((t) => t.classList.toggle('active', t.dataset.mode === m));
    nameField.hidden = m === 'login';
    submitBtn.textContent = m === 'login' ? 'Войти' : 'Создать аккаунт';
    switchHint.innerHTML = m === 'login'
      ? 'Нет аккаунта? <a href="#" id="switch-link" style="font-weight:600;color:var(--ink)">Зарегистрироваться</a>'
      : 'Уже есть аккаунт? <a href="#" id="switch-link" style="font-weight:600;color:var(--ink)">Войти</a>';
    document.getElementById('switch-link').addEventListener('click', (e) => { e.preventDefault(); setMode(m === 'login' ? 'register' : 'login'); });
    document.getElementById('password').autocomplete = m === 'login' ? 'current-password' : 'new-password';
    errorEl.textContent = '';
  }

  tabs.forEach((t) => t.addEventListener('click', () => setMode(t.dataset.mode)));
  switchLink.addEventListener('click', (e) => { e.preventDefault(); setMode(m === 'login' ? 'register' : 'login'); });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorEl.textContent = '';
    submitBtn.disabled = true;
    const payload = {
      email: document.getElementById('email').value.trim(),
      password: document.getElementById('password').value,
    };
    if (mode === 'register') payload.name = document.getElementById('name').value.trim();
    try {
      const url = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      await api(url, { method: 'POST', body: payload });
      window.location.href = '/app.html';
    } catch (err) {
      errorEl.textContent = err.message || 'Что-то пошло не так';
      submitBtn.disabled = false;
    }
  });

  // Если уже авторизован — сразу в кабинет
  api('/api/auth/me').then(() => { window.location.href = '/app.html'; }).catch(() => {});
});
