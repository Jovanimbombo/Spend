(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));

  // Préférences (clés séparées, lues même si les données sont vides).
  const getPref = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const setPref = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* stockage bloqué */ } };

  let data = Store.load();
  let lang = I18N.LANGS.includes(getPref('spend.lang')) ? getPref('spend.lang') : 'fr';
  let view = 'home';
  let editingId = null;
  let formCur = 'CDF';
  let formCat = 'food';
  let draftPhoto = '';
  let confirmAction = null;

  const t = (key, vars) => {
    let s = I18N.dict[lang][key] || I18N.dict.fr[key] || key;
    for (const k in vars) s = s.replace('{' + k + '}', vars[k]);
    return s;
  };

  /* ---------- Dates, cycles, montants ---------- */
  const pad = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const fromIso = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const short = s => s.split('-').reverse().join('/');

  function cycleOf(dateIso) {
    const d = fromIso(dateIso);
    const sd = data.settings.startDay;
    return iso(new Date(d.getFullYear(), d.getMonth() - (d.getDate() < sd ? 1 : 0), sd));
  }
  const currentCycle = () => cycleOf(iso(new Date()));
  function shiftCycle(key, n) { const d = fromIso(key); d.setMonth(d.getMonth() + n); return iso(d); }
  function cycleEnd(key) { const d = fromIso(shiftCycle(key, 1)); d.setDate(d.getDate() - 1); return iso(d); }
  const cycleText = key => short(key) + ' – ' + short(cycleEnd(key));

  function cycleList() {
    const set = new Set([currentCycle()]);
    data.expenses.forEach(e => set.add(cycleOf(e.date)));
    return Array.from(set).sort().reverse();
  }

  const convert = (amount, from, to) =>
    from === to ? amount : from === 'USD' ? amount * data.settings.rate : amount / data.settings.rate;

  function money(n, cur) {
    const digits = cur === 'CDF' ? 0 : 2;
    const s = new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'fr-FR',
      { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);
    return cur === 'USD' ? s + ' $' : s + ' FC';
  }
  const otherCur = c => c === 'USD' ? 'CDF' : 'USD';

  // Accepte "1 500", "1.500", "12,5" et "12.50".
  function parseAmount(text) {
    let s = String(text).replace(/\s/g, '');
    if (/^\d{1,3}([.,]\d{3})+$/.test(s) && !s.startsWith('0')) s = s.replace(/[.,]/g, '');
    else s = s.replace(',', '.');
    const n = /^\d+(\.\d+)?$/.test(s) ? Number(s) : NaN;
    return Number.isFinite(n) && n > 0 && n <= 1e12 ? Math.round(n * 100) / 100 : null;
  }

  const inCycle = key => data.expenses.filter(e => cycleOf(e.date) === key);
  const sum = (list, cur) => list.reduce((s, e) => s + convert(e.amount, e.currency, cur), 0);

  // Budget du cycle, sinon le dernier budget défini avant ce cycle.
  function budgetFor(key) {
    const found = Object.keys(data.budgets).filter(k => k <= cycleEnd(key)).sort().pop();
    return found ? data.budgets[found] : null;
  }

  function categories(list, cur) {
    return Store.CATEGORIES
      .map(key => ({ key, value: sum(list.filter(e => e.category === key), cur) }))
      .filter(p => p.value > 0)
      .sort((a, b) => b.value - a.value);
  }

  /* ---------- Aides DOM ---------- */
  function h(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function dot(cat) { const n = h('span', 'dot'); n.style.background = Charts.COLORS[cat]; return n; }
  function option(value, label) { const o = h('option', '', label); o.value = value; return o; }
  function fill(select, options, wanted) {
    select.replaceChildren(...options.map(o => option(o[0], o[1])));
    select.value = options.some(o => o[0] === wanted) ? wanted : options[0][0];
  }
  function toast(msg) {
    const n = $('#toast');
    n.textContent = msg;
    n.classList.add('show');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => n.classList.remove('show'), 2800);
  }
  function persist(msg) {
    const ok = Store.save(data);
    toast(ok ? msg : t('errSave'));
    return ok;
  }

  function chartBlock(list, cur) {
    const box = h('div');
    const parts = categories(list, cur);
    if (!parts.length) { box.appendChild(h('p', 'muted', t('noData'))); return box; }
    const total = parts.reduce((s, p) => s + p.value, 0);
    Charts.draw(box, parts, t('byCategory'));
    const ul = h('ul', 'legend');
    parts.forEach(p => {
      const li = h('li');
      li.append(dot(p.key), h('span', 'name', t(p.key)),
        h('b', '', Math.round(p.value / total * 100) + ' %'), h('span', 'muted', money(p.value, cur)));
      ul.appendChild(li);
    });
    box.appendChild(ul);
    return box;
  }

  function avatar(node, name, photo) {
    node.replaceChildren();
    if (photo) {
      const img = h('img'); img.src = photo; img.alt = ''; node.appendChild(img);
    } else {
      // Silhouette neutre quand il n'y a pas de photo.
      const NS = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('aria-hidden', 'true');
      const path = document.createElementNS(NS, 'path');
      path.setAttribute('d', 'M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zm0 2c-4.4 0-8 2.2-8 5v2h16v-2c0-2.8-3.6-5-8-5z');
      svg.appendChild(path);
      node.appendChild(svg);
    }
  }

  /* ---------- Rendu ---------- */
  function renderHome() {
    const key = currentCycle();
    const cur = data.settings.display;
    const list = inCycle(key);
    const spent = sum(list, cur);
    const b = budgetFor(key);
    const budget = b ? convert(b.amount, b.currency, cur) : 0;
    const name = data.profile.name;

    avatar($('#avatarHome'), name, data.profile.photo);
    $('#hello').textContent = t('hello') + (name ? ', ' + name : '');
    $('#cycleLabel').textContent = t('cycle') + ' : ' + cycleText(key);
    $$('#displayCur button').forEach(x => x.setAttribute('aria-pressed', x.dataset.cur === cur));
    $('#budgetValue').textContent = b ? money(budget, cur) : '—';
    $('#spentValue').textContent = money(spent, cur);

    const rest = budget - spent;
    $('#remaining').textContent = b ? money(rest, cur) : '—';
    $('#remaining').className = 'big' + (b && rest < 0 ? ' bad' : '');
    $('#remainingAlt').textContent = b ? '≈ ' + money(convert(rest, cur, otherCur(cur)), otherCur(cur)) : '';

    const ratio = b ? spent / budget : 0;
    const level = ratio >= 0.99999 ? 'bad' : ratio >= 0.7 ? 'warn' : 'ok';
    // Arrondi vers le bas : 99,6 % ne doit pas s'afficher "100 %".
    const pct = Math.floor(ratio * 100 + 0.001);
    $('#bar').className = level;
    $('#bar').style.width = Math.min(ratio * 100, 100) + '%';
    $('#barBox').setAttribute('aria-valuenow', Math.min(pct, 100));
    $('#status').className = 'status ' + (b ? level : 'muted');
    $('#status').textContent = b
      ? t({ ok: 'statusOk', warn: 'statusWarn', bad: 'statusBad' }[level], { p: pct })
      : t('noBudget');

    Charts.clear($('#chart'));
    $('#chart').appendChild(chartBlock(list, cur));
    const hasDemo = data.expenses.some(e => e.demo);
    $('#removeDemo').hidden = !hasDemo;
    $('#loadDemo').hidden = hasDemo;
  }

  function renderHistory() {
    const first = $('#fCycle').options.length === 0;
    fill($('#fCycle'), [['all', t('all')], ...cycleList().map(k => [k, cycleText(k)])],
      first ? currentCycle() : $('#fCycle').value);
    fill($('#fCat'), [['all', t('all')], ...Store.CATEGORIES.map(c => [c, t(c)])], $('#fCat').value);
    fill($('#fCur'), [['all', t('all')], ['CDF', 'CDF'], ['USD', 'USD']], $('#fCur').value);

    const month = $('#fCycle').value, cat = $('#fCat').value, cur = $('#fCur').value;
    const list = data.expenses
      .filter(e => (month === 'all' || cycleOf(e.date) === month)
        && (cat === 'all' || e.category === cat)
        && (cur === 'all' || e.currency === cur))
      .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

    const shown = data.settings.display;
    $('#histTotal').textContent = list.length
      ? t('total') + ' : ' + money(sum(list, shown), shown) + ' (' + list.length + ')'
      : t('noData');
    $('#list').replaceChildren(...list.map(e => {
      const li = h('li');
      const btn = h('button', 'item');
      btn.type = 'button';
      const info = h('span', 'info');
      info.append(h('strong', '', t(e.category)), h('small', '', short(e.date) + (e.note ? ' · ' + e.note : '')));
      btn.append(dot(e.category), info, h('strong', 'amt', money(e.amount, e.currency)));
      btn.addEventListener('click', () => openExpense(e));
      li.appendChild(btn);
      return li;
    }));
  }

  function renderReport() {
    const select = $('#rCycle');
    fill(select, cycleList().map(k => [k, cycleText(k)]), select.value || currentCycle());
    const key = select.value;
    const cur = data.settings.display;
    const list = inCycle(key);
    const total = sum(list, cur);
    const root = h('div', 'report');

    const head = h('div', 'printhead');
    head.append(h('h2', '', 'Spend · ' + t('report') + (data.profile.name ? ' · ' + data.profile.name : '')),
      h('p', '', cycleText(key)));
    root.appendChild(head);

    const summary = h('div', 'card');
    const dl = h('dl');
    const line = (label, value, cls) => {
      const row = h('div'); row.append(h('dt', '', label), h('dd', cls, value)); dl.appendChild(row);
    };
    const b = budgetFor(key);
    if (b) {
      const budget = convert(b.amount, b.currency, cur);
      line(t('budget'), money(budget, cur));
      line(t('spent'), money(total, cur));
      line(t('remaining'), money(budget - total, cur), budget - total < 0 ? 'bad' : 'ok');
    } else line(t('spent'), money(total, cur));
    line(t('count'), String(list.length));

    if (list.length) {
      const today = iso(new Date());
      const last = today < cycleEnd(key) ? (today < key ? key : today) : cycleEnd(key);
      const days = Math.round((fromIso(last) - fromIso(key)) / 86400000) + 1;
      // La moyenne ignore les dépenses datées après aujourd'hui.
      line(t('average'), money(sum(list.filter(e => e.date <= last), cur) / days, cur));

      const byDay = {};
      list.forEach(e => { byDay[e.date] = (byDay[e.date] || 0) + convert(e.amount, e.currency, cur); });
      const top = Object.entries(byDay).sort((x, y) => y[1] - x[1])[0];
      const weekday = t('weekdays').split(',')[fromIso(top[0]).getDay()];
      line(t('topDay'), weekday + ' ' + short(top[0]) + ' : ' + money(top[1], cur));
      line(t('topCat'), t(categories(list, cur)[0].key));
    }

    const prev = sum(inCycle(shiftCycle(key, -1)), cur);
    if (prev > 0) {
      const diff = total - prev;
      const sign = diff > 0 ? '+' : '';
      line(t('compare'), sign + money(diff, cur) + ' (' + sign + Math.round(diff / prev * 100) + ' %)',
        diff > 0 ? 'bad' : 'ok');
    } else line(t('compare'), t('noPrevious'));
    summary.appendChild(dl);

    const chart = h('div', 'card');
    chart.append(h('h2', '', t('byCategory')), chartBlock(list, cur));
    root.append(summary, chart);
    const credit = h('p', 'printhead', 'Développé par Jovani Mbombo · 1 USD = ' + money(data.settings.rate, 'CDF'));
    root.appendChild(credit);
    Charts.clear($('#reportBody'));
    $('#reportBody').appendChild(root);
  }

  function renderSettings() {
    $('#rate').value = String(data.settings.rate);
    fill($('#startDay'), Array.from({ length: 28 }, (_, i) => [String(i + 1), String(i + 1)]),
      String(data.settings.startDay));
  }

  function render() {
    avatar($('#avatarTab'), data.profile.name, data.profile.photo);
    $$('.view').forEach(v => { v.hidden = v.dataset.view !== view; });
    $$('.tabs button').forEach(x => {
      if (x.dataset.go === view) x.setAttribute('aria-current', 'page');
      else x.removeAttribute('aria-current');
    });
    ({ home: renderHome, history: renderHistory, report: renderReport, profile: renderSettings })[view]();
  }

  function applyLanguage() {
    document.documentElement.lang = lang;
    $('#lang').value = lang;
    $$('[data-i18n]').forEach(n => { n.textContent = t(n.dataset.i18n); });
    $$('[data-i18n-aria]').forEach(n => n.setAttribute('aria-label', t(n.dataset.i18nAria)));
    render();
  }

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    $('#theme').textContent = theme === 'dark' ? '☀' : '☾';
    $('meta[name="theme-color"]').content = theme === 'dark' ? '#181D25' : '#FFFFFF';
  }

  /* ---------- Navigation et bouton Retour ---------- */
  // Pile : [accueil] puis au plus un onglet, puis au plus une fenêtre.
  function go(next) {
    if (next === view) return;
    if (next === 'home') { history.back(); return; }
    if (view === 'home') history.pushState({ view: next }, '');
    else history.replaceState({ view: next }, '');
    view = next;
    render();
    scrollTo(0, 0);
  }
  // Marque les fermetures faites par le code, pour ne pas reculer deux fois dans l'historique.
  const hideDialogs = () => $$('dialog[open]').forEach(d => { d.dataset.byCode = '1'; d.close(); });
  function openModal(id) {
    const replace = history.state && history.state.modal;
    hideDialogs();
    history[replace ? 'replaceState' : 'pushState']({ view, modal: id }, '');
    $('#' + id).showModal();
  }
  function closeModal() {
    hideDialogs();
    if (history.state && history.state.modal) history.back();
  }
  addEventListener('popstate', e => {
    hideDialogs();
    view = (e.state && e.state.view) || 'home';
    render();
  });

  function ask(text, action) {
    confirmAction = action;
    $('#confirmText').textContent = text;
    openModal('confirm');
  }

  /* ---------- Dépenses ---------- */
  function paintExpenseForm() {
    $$('#expCur button').forEach(x => x.setAttribute('aria-pressed', x.dataset.cur === formCur));
    $$('#chips button').forEach(x => x.setAttribute('aria-pressed', x.dataset.cat === formCat));
  }
  function openExpense(e) {
    editingId = e ? e.id : null;
    formCur = e ? e.currency : (getPref('spend.lastCur') === 'USD' ? 'USD' : 'CDF');
    formCat = e ? e.category : 'food';
    $('#expenseTitle').textContent = t(e ? 'editExpense' : 'addExpense');
    $('#amount').value = e ? String(e.amount) : '';
    $('#note').value = e ? e.note : '';
    $('#date').value = e ? e.date : iso(new Date());
    $('#expError').textContent = '';
    $('#deleteExp').hidden = !e;
    $('#chips').replaceChildren(...Store.CATEGORIES.map(c => {
      const b = h('button'); b.type = 'button'; b.dataset.cat = c;
      b.append(dot(c), h('span', '', t(c)));
      b.addEventListener('click', () => { formCat = c; paintExpenseForm(); });
      return b;
    }));
    paintExpenseForm();
    openModal('expense');
    if (!e) $('#amount').focus();
  }

  $('#expenseForm').addEventListener('submit', ev => {
    ev.preventDefault();
    const amount = parseAmount($('#amount').value);
    const date = $('#date').value;
    if (!amount) { $('#expError').textContent = t('errAmount'); return; }
    if (!Store.isDate(date)) { $('#expError').textContent = t('errDate'); return; }
    const old = data.expenses.find(e => e.id === editingId);
    const item = {
      id: old ? old.id : Store.newId(), amount, currency: formCur,
      category: formCat, note: $('#note').value.trim(), date
    };
    const before = data.expenses.slice();
    if (old) data.expenses[data.expenses.indexOf(old)] = item;
    else data.expenses.push(item);
    setPref('spend.lastCur', formCur);
    if (!persist(t('saved'))) { data.expenses = before; return; }
    closeModal();
    render();
  });

  $('#deleteExp').addEventListener('click', () => {
    const id = editingId;
    ask(t('deleteAsk'), () => {
      data.expenses = data.expenses.filter(e => e.id !== id);
      persist(t('deleted'));
    });
  });

  /* ---------- Budget, réglages ---------- */
  $('#editBudget').addEventListener('click', () => {
    const b = budgetFor(currentCycle());
    $('#budgetAmount').value = b ? String(b.amount) : '';
    $('#budgetCur').value = b ? b.currency : data.settings.display;
    $('#budgetCycle').textContent = cycleText(currentCycle());
    $('#budgetError').textContent = '';
    openModal('budget');
  });
  $('#budgetForm').addEventListener('submit', ev => {
    ev.preventDefault();
    const amount = parseAmount($('#budgetAmount').value);
    if (!amount) { $('#budgetError').textContent = t('errAmount'); return; }
    data.budgets[currentCycle()] = { amount, currency: $('#budgetCur').value };
    persist(t('saved'));
    closeModal();
    render();
  });

  $('#settingsForm').addEventListener('submit', ev => {
    ev.preventDefault();
    const rate = parseAmount($('#rate').value);
    if (!rate) { toast(t('errAmount')); return; }
    const startDay = Number($('#startDay').value);
    if (startDay !== data.settings.startDay) {
      // Rattache chaque budget au cycle correspondant avec le nouveau jour de début.
      const old = data.budgets;
      data.settings.startDay = startDay;
      data.budgets = {};
      Object.keys(old).sort().forEach(k => {
        const d = fromIso(k);
        data.budgets[iso(new Date(d.getFullYear(), d.getMonth(), startDay))] = old[k];
      });
      $('#fCycle').replaceChildren();
      $('#rCycle').replaceChildren();
    }
    data.settings.rate = rate;
    persist(t('saved'));
    renderSettings();
  });

  $('#displayCur').addEventListener('click', ev => {
    const cur = ev.target.dataset.cur;
    if (!cur) return;
    data.settings.display = cur;
    Store.save(data);
    render();
  });

  /* ---------- Profil ---------- */
  function openProfile() {
    draftPhoto = data.profile.photo;
    $('#name').value = data.profile.name;
    paintProfile();
    openModal('profile');
  }
  function paintProfile() {
    avatar($('#avatarEdit'), $('#name').value, draftPhoto);
    $('#photoRemove').hidden = !draftPhoto;
  }
  // Recadre au carré et compresse en JPEG 200 x 200.
  function compress(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const side = Math.min(img.naturalWidth, img.naturalHeight);
        const c = document.createElement('canvas');
        c.width = c.height = 200;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, 200, 200);
        ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, 200, 200);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('image')); };
      img.src = url;
    });
  }
  $('#photoBtn').addEventListener('click', () => $('#photoFile').click());
  $('#photoFile').addEventListener('change', async ev => {
    const file = ev.target.files[0];
    ev.target.value = '';
    if (!file) return;
    try { draftPhoto = await compress(file); paintProfile(); }
    catch (e) { toast(t('errPhoto')); }
  });
  $('#photoRemove').addEventListener('click', () => { draftPhoto = ''; paintProfile(); });
  $('#name').addEventListener('input', paintProfile);
  $('#profileForm').addEventListener('submit', ev => {
    ev.preventDefault();
    data.profile = { name: $('#name').value.trim(), photo: Store.cleanPhoto(draftPhoto) };
    persist(t('saved'));
    closeModal();
    render();
  });

  /* ---------- Sauvegarde ---------- */
  $('#export').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify({ app: 'Spend', version: 1, exportedAt: new Date().toISOString(), data }, null, 2)],
      { type: 'application/json' });
    const a = h('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'spend-' + iso(new Date()) + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  });
  $('#importBtn').addEventListener('click', () => $('#importFile').click());
  $('#importFile').addEventListener('change', async ev => {
    const file = ev.target.files[0];
    ev.target.value = '';
    if (!file) return;
    try {
      if (file.size > 5e6) throw new Error('size');
      const next = Store.parseBackup(await file.text());
      ask(t('importAsk', { n: next.expenses.length }), () => {
        if (!Store.save(next)) { toast(t('errSave')); return; }
        data = next;
        $('#fCycle').replaceChildren();
        $('#rCycle').replaceChildren();
        toast(t('importOk'));
      });
    } catch (e) { toast(t('importBad')); }
  });
  $('#wipe').addEventListener('click', () => ask(t('wipeAsk'), () => {
    data = Store.empty();
    persist(t('deleted'));
  }));

  /* ---------- Démo ---------- */
  $('#loadDemo').addEventListener('click', () => {
    const now = new Date();
    const start = currentCycle();
    const span = Math.round((fromIso(iso(now)) - fromIso(start)) / 86400000) + 1;
    const samples = [
      [3000, 'CDF', 'transport'], [12000, 'CDF', 'food'], [5, 'USD', 'data'], [60, 'USD', 'rent'],
      [15000, 'CDF', 'study'], [8, 'USD', 'health'], [4000, 'CDF', 'transport'], [20000, 'CDF', 'food'],
      [5000, 'CDF', 'other']
    ];
    [start, shiftCycle(start, -1)].forEach((key, c) => {
      samples.forEach((s, i) => {
        const d = fromIso(key);
        d.setDate(d.getDate() + (i * 3) % (c === 0 ? span : 28));
        data.expenses.push({
          id: Store.newId(), amount: c ? Math.round(s[0] * 1.15) : s[0], currency: s[1],
          category: s[2], note: 'Démo', date: iso(d), demo: true
        });
      });
    });
    if (!budgetFor(shiftCycle(start, -1))) data.budgets[shiftCycle(start, -1)] = { amount: 150, currency: 'USD', demo: true };
    persist(t('demoLoaded'));
    render();
  });
  $('#removeDemo').addEventListener('click', () => {
    data.expenses = data.expenses.filter(e => !e.demo);
    for (const k in data.budgets) if (data.budgets[k].demo) delete data.budgets[k];
    $('#fCycle').replaceChildren();
    $('#rCycle').replaceChildren();
    persist(t('deleted'));
    render();
  });

  /* ---------- Événements généraux ---------- */
  $$('[data-go]').forEach(b => b.addEventListener('click', () => go(b.dataset.go)));
  $$('[data-open]').forEach(b => b.addEventListener('click', () =>
    b.dataset.open === 'profile' ? openProfile() : openModal(b.dataset.open)));
  $$('[data-close]').forEach(b => b.addEventListener('click', closeModal));
  $$('dialog').forEach(d => {
    d.addEventListener('cancel', ev => { ev.preventDefault(); closeModal(); });
    // Certains navigateurs ferment quand même avec Échap ou Retour.
    d.addEventListener('close', () => {
      if (d.dataset.byCode) { delete d.dataset.byCode; return; }
      if (history.state && history.state.modal === d.id && !d.open) history.back();
    });
  });
  $('#confirmYes').addEventListener('click', () => {
    const action = confirmAction;
    confirmAction = null;
    if (action) action();
    closeModal();
    render();
  });
  $('#add').addEventListener('click', () => openExpense(null));
  $('#expCur').addEventListener('click', ev => {
    if (ev.target.dataset.cur) { formCur = ev.target.dataset.cur; paintExpenseForm(); }
  });
  ['#fCycle', '#fCat', '#fCur'].forEach(s => $(s).addEventListener('change', renderHistory));
  $('#rCycle').addEventListener('change', renderReport);
  $('#print').addEventListener('click', () => print());
  addEventListener('beforeprint', () => { if (view === 'report') renderReport(); });
  $('#lang').addEventListener('change', ev => {
    lang = ev.target.value;
    setPref('spend.lang', lang);
    applyLanguage();
  });
  $('#theme').addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    setPref('spend.theme', next);
    applyTheme(next);
  });

  // Logo de secours en SVG si assets/logo.png est absent.
  const logo = $('#logo');
  const fallback = () => { if (!logo.src.endsWith('.svg')) logo.src = 'assets/logo.svg'; };
  logo.addEventListener('error', fallback);
  if (logo.complete && !logo.naturalWidth) fallback();

  /* ---------- Installation ---------- */
  let installEvent = null;
  const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  addEventListener('beforeinstallprompt', ev => { ev.preventDefault(); installEvent = ev; });
  addEventListener('appinstalled', () => { installEvent = null; $('#install').hidden = true; });
  $('#install').hidden = installed();
  $('#install').addEventListener('click', async () => {
    if (installEvent) {
      const prompt = installEvent;
      installEvent = null; // une invitation ne sert qu'une fois
      prompt.prompt();
      await prompt.userChoice;
      return;
    }
    const ua = navigator.userAgent;
    const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    // Le navigateur intégré de Facebook ou Instagram ne sait pas installer.
    const inApp = /FBAN|FBAV|Instagram/.test(ua);
    $('#installText').textContent = t(inApp ? 'installInApp' : ios ? 'installIos' : 'installAndroid');
    openModal('installHelp');
  });
  $('#composer').addEventListener('click', () => openExpense(null));

  // Une autre fenêtre de Spend a modifié les données.
  addEventListener('storage', ev => {
    if (ev.key === 'spend.data.v1') { data = Store.load(); render(); }
  });

  /* ---------- Démarrage ---------- */
  history.replaceState({ view: 'home' }, '');
  applyTheme(document.documentElement.dataset.theme);
  applyLanguage();

  if (!getPref('spend.welcomed')) {
    setPref('spend.welcomed', '1');
    openProfile();
  }
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
})();
