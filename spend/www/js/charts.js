// Graphique en anneau : Chart.js (copie locale, hors ligne), avec un SVG de secours.
(function () {
  'use strict';
  const COLORS = {
    transport: '#1457C8', food: '#D9730D', data: '#7A3FC4', rent: '#0F8A8A',
    study: '#B8860B', health: '#C0262D', other: '#6B7280'
  };
  const NS = 'http://www.w3.org/2000/svg';

  function el(tag, attrs, text) {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (text !== undefined) n.textContent = text;
    return n;
  }

  // parts : [{ key, value }]
  function donut(parts, label) {
    const total = parts.reduce((s, p) => s + p.value, 0);
    const svg = el('svg', { viewBox: '0 0 42 42', class: 'donut', role: 'img', 'aria-label': label });
    let offset = 25;
    for (const p of parts) {
      const pct = p.value / total * 100;
      svg.appendChild(el('circle', {
        cx: 21, cy: 21, r: 15.9155, fill: 'none', stroke: COLORS[p.key], 'stroke-width': 7,
        'stroke-dasharray': pct + ' ' + (100 - pct), 'stroke-dashoffset': offset
      }));
      offset -= pct;
    }
    return svg;
  }

  // Dessine dans "box", déjà vide, le graphique des parts [{ key, value }].
  function draw(box, parts, label) {
    if (!window.Chart) { box.appendChild(donut(parts, label)); return; }
    const canvas = document.createElement('canvas');
    canvas.className = 'donut';
    canvas.width = canvas.height = 180;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', label);
    box.appendChild(canvas);
    new window.Chart(canvas, {
      type: 'doughnut',
      data: { datasets: [{
        data: parts.map(p => p.value),
        backgroundColor: parts.map(p => COLORS[p.key]),
        borderWidth: 0
      }] },
      // Taille fixe et sans animation : le graphique est toujours prêt à imprimer.
      options: {
        responsive: false, animation: false, cutout: '62%', events: [], devicePixelRatio: 3,
        plugins: { legend: { display: false }, tooltip: { enabled: false } }
      }
    });
  }

  // Libère les graphiques d'une zone avant de la redessiner.
  function clear(zone) {
    if (window.Chart) zone.querySelectorAll('canvas').forEach(c => {
      const chart = window.Chart.getChart(c);
      if (chart) chart.destroy();
    });
    zone.replaceChildren();
  }

  window.Charts = { COLORS, draw, clear };
})();
