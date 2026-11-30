/* PowerBrain — choix du mode clair ou sombre, chargé dans le <head> pour éviter un éclair de la mauvaise couleur.
   Par défaut : le réglage de l'ordinateur ou du téléphone. Si la personne a choisi avec le bouton soleil/lune,
   son choix est gardé dans le navigateur (localStorage « pb-theme »). */
(function () {
  var t = null;
  try { t = localStorage.getItem('pb-theme'); } catch (e) { /* stockage indisponible */ }
  if (t !== 'light' && t !== 'dark') t = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', t);
})();
