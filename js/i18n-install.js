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
    installInApp: [
      'Ouvrez d’abord ce lien dans Chrome (Android) ou Safari (iPhone), avec le menu en haut, puis touchez « Installer ».',
      'First open this link in Chrome (Android) or Safari (iPhone) from the top menu, then tap “Install”.',
      'Fungola liboso lien oyo na Chrome (Android) to Safari (iPhone) na menu ya likolo, na nsima fina « Installer ».',
      'Kwanza fungua kiungo hiki kwenye Chrome (Android) au Safari (iPhone) kupitia menyu ya juu, kisha sakinisha.',
      'Zibula ntete lien yai na Chrome (Android) to Safari (iPhone) na menu ya zulu, na nima fina « Installer ».',
      'Unzulula diambedi lien eu mu Chrome (Android) anyi Safari (iPhone) ne menu wa kulu, pashishe kuata « Installer ».'],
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
