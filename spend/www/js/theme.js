// Appliqué avant l'affichage pour éviter un flash du mauvais thème.
(function () {
  try {
    if (localStorage.getItem('spend.theme') === 'dark') document.documentElement.dataset.theme = 'dark';
  } catch (e) { /* stockage indisponible : thème clair */ }
})();
