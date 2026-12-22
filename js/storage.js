// Données 100 % locales : lecture, validation, écriture.
(function () {
  'use strict';
  const KEY = 'spend.data.v1';
  const CATEGORIES = ['transport', 'food', 'data', 'rent', 'study', 'health', 'other'];
  const DEFAULT_RATE = 2300; // CDF pour 1 USD, modifiable dans les réglages

  const empty = () => ({
    profile: { name: '', photo: '' },
    settings: { rate: DEFAULT_RATE, startDay: 1, display: 'USD' },
    budgets: {},
    expenses: []
  });

  const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  const isCur = c => c === 'CDF' || c === 'USD';
  const positive = n => typeof n === 'number' && Number.isFinite(n) && n > 0 && n <= 1e12;
  const isDate = s => {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    const [y, m, d] = s.split('-').map(Number);
    const x = new Date(y, m - 1, d);
    return y > 1999 && x.getMonth() === m - 1 && x.getDate() === d;
  };
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const cleanPhoto = p =>
    typeof p === 'string' && p.length < 200000 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(p) ? p : '';

  // Ne garde que des valeurs valides (fichier importé ou données abîmées).
  function sanitize(raw) {
    const out = empty();
    if (!isObj(raw)) return out;
    if (isObj(raw.profile)) {
      out.profile.name = String(raw.profile.name || '').slice(0, 40);
      out.profile.photo = cleanPhoto(raw.profile.photo);
    }
    const s = isObj(raw.settings) ? raw.settings : {};
    if (positive(s.rate)) out.settings.rate = s.rate;
    if (Number.isInteger(s.startDay) && s.startDay >= 1 && s.startDay <= 28) out.settings.startDay = s.startDay;
    if (isCur(s.display)) out.settings.display = s.display;
    if (isObj(raw.budgets)) {
      for (const [k, b] of Object.entries(raw.budgets)) {
        if (isDate(k) && isObj(b) && positive(b.amount) && isCur(b.currency)) {
          out.budgets[k] = { amount: b.amount, currency: b.currency };
          if (b.demo === true) out.budgets[k].demo = true;
        }
      }
    }
    const ids = new Set();
    for (const e of Array.isArray(raw.expenses) ? raw.expenses : []) {
      if (!isObj(e) || !positive(e.amount) || !isCur(e.currency) || !isDate(e.date)) continue;
      let id = typeof e.id === 'string' && e.id ? e.id.slice(0, 40) : newId();
      while (ids.has(id)) id = newId();
      ids.add(id);
      const item = {
        id, amount: e.amount, currency: e.currency, date: e.date,
        category: CATEGORIES.includes(e.category) ? e.category : 'other',
        note: String(e.note || '').slice(0, 120)
      };
      if (e.demo === true) item.demo = true;
      out.expenses.push(item);
    }
    return out;
  }

  function load() {
    let text = null;
    try {
      text = localStorage.getItem(KEY);
      return text ? sanitize(JSON.parse(text)) : empty();
    } catch (e) {
      // Données illisibles : on en garde une copie avant de repartir à vide.
      try { if (text) localStorage.setItem(KEY + '.corrupt', text); } catch (_) { /* quota */ }
      return empty();
    }
  }

  function save(data) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); return true; }
    catch (e) { return false; }
  }

  function parseBackup(text) {
    const raw = JSON.parse(text);
    if (!isObj(raw) || raw.app !== 'Spend' || !isObj(raw.data) || !Array.isArray(raw.data.expenses)) {
      throw new Error('format');
    }
    return sanitize(raw.data);
  }

  window.Store = { CATEGORIES, empty, load, save, parseBackup, newId, isDate, cleanPhoto };
})();
