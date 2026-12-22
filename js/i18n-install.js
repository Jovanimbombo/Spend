// Textes de l'installation. Ordre : fr, en, ln, sw, kg, lua.
(function () {
  'use strict';
  const T = {
    installAndroid: [
      'Dans Chrome, touchez le menu ⋮ puis « Installer l’application » ou « Ajouter à l’écran d’accueil ».',
      'In Chrome, tap the ⋮ menu, then “Install app” or “Add to Home screen”.',
      'Na Chrome, fina menu ⋮ na nsima « Installer l’application » to « Ajouter à l’écran d’accueil ».',
      'Kwenye Chrome, gusa menyu ⋮ kisha “Sakinisha programu” au “Ongeza kwenye skrini ya kwanza”.',
      'Na Chrome, fina menu ⋮ na nima « Installer l’application » to « Ajouter à l’écran d’accueil ».',
      'Mu Chrome, kuata menu ⋮ pashishe « Installer l’application » anyi « Ajouter à l’écran d’accueil ».'],
    installIos: [
      'Dans Safari, touchez le bouton Partager puis « Sur l’écran d’accueil » et « Ajouter ».',
      'In Safari, tap the Share button, then “Add to Home Screen” and “Add”.',
      'Na Safari, fina bouton Partager na nsima « Sur l’écran d’accueil » mpe « Ajouter ».',
      'Kwenye Safari, gusa kitufe cha Kushiriki kisha “Ongeza kwenye skrini ya mwanzo” na “Ongeza”.',
      'Na Safari, fina bouton Partager na nima « Sur l’écran d’accueil » ti « Ajouter ».',
      'Mu Safari, kuata bouton Partager pashishe « Sur l’écran d’accueil » ne « Ajouter ».']
  };
  window.I18N.LANGS.forEach((lang, i) => {
    for (const key in T) window.I18N.dict[lang][key] = T[key][i];
  });
})();
