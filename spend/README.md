# Spend v1.0
Développé par Jovani Mbombo

## Tester sur votre ordinateur
    cd www
    python -m http.server 8000
Ouvrez http://localhost:8000 (ne pas ouvrir index.html en double-cliquant : la PWA a besoin d'un serveur).

## Mettre votre logo
1. Remplacez www/assets/logo.png (image carrée, 512 x 512 ou plus).
2. Lancez : pip install pillow && python tools/generer-icones.py
3. Changez VERSION dans www/sw.js.

## Mise en ligne gratuite (GitHub Pages)
1. Créez un dépôt GitHub public et envoyez-y tout le dossier spend (branche main), y compris .github.
   Avec Git : git init && git add . && git commit -m "Spend v1.0" && git branch -M main
   puis git remote add origin URL_DU_DEPOT && git push -u origin main
2. Dans le dépôt : Settings > Pages > Source : GitHub Actions.
3. Onglet Actions : relancez "Publier sur GitHub Pages" si besoin, puis ouvrez l'adresse affichée.

Vercel : importez le dépôt sur vercel.com, preset "Other" ; vercel.json publie déjà www/.
L'offre gratuite Hobby de Vercel est réservée à un usage non commercial.

## Google Play et App Store avec Capacitor (plus tard)
    npm init -y
    npm i @capacitor/core && npm i -D @capacitor/cli
    npx cap init Spend com.jovanimbombo.spend --web-dir www
    npm i @capacitor/android @capacitor/ios
    npx cap add android
    npx cap add ios      (nécessite un Mac avec Xcode)
    npx cap sync

À adapter AVANT publication, car ces fonctions du navigateur ne marchent pas telles quelles dans l'application native :
- Export JSON : utiliser @capacitor/filesystem et @capacitor/share.
- Impression / PDF : window.print() demande un plugin d'impression.
- Retour Android : tester, au besoin avec @capacitor/app.
- Données : envisager @capacitor/preferences ou SQLite, le système pouvant vider le stockage web.
- Les données de la version web ne passent pas automatiquement dans l'application : exporter puis importer.

Publication : compte développeur Google Play (paiement unique) et Apple Developer (abonnement annuel).
L'hébergement web est gratuit, pas les boutiques.

## Chart.js
Copie locale dans www/js/vendor/ (licence MIT jointe) : aucun CDN, fonctionne hors ligne.

## Limites connues
- Un seul taux CDF/USD : le modifier recalcule aussi les anciens mois.
- Traductions lingala, swahili, kikongo et tshiluba à faire relire par des locuteurs natifs.
