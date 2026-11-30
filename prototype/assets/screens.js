/* PowerBrain — prototype. Liste des écrans (docs/ecrans.md) et des états à tester. */
window.PB = window.PB || {};
PB.SCREENS = [
  { code: 'E1', name: 'Connexion', url: '/connexion', href: 'connexion.html', desc: 'E-mail et mot de passe ; erreur avec le mot de passe « faux ».' },
  { code: 'E2', name: 'Inscription', url: '/inscription', href: 'inscription.html', desc: 'Prénom et nom facultatifs ; e-mail déjà utilisé.' },
  { code: 'E3', name: 'Bienvenue', url: '/bienvenue', href: 'bienvenue.html', desc: 'Créer son organisation, ou attendre d\'être ajouté·e.' },
  { code: 'E4', name: 'Dashboard', url: '/dashboard', href: 'dashboard.html', desc: 'Cerveau 3D au centre, chiffres à gauche, activité à droite.' },
  { code: 'E5', name: 'Cerveau plein écran', url: '/cerveau', href: 'cerveau.html', desc: 'Le cerveau seul, avec filtres et couleurs.' },
  { code: 'E6', name: 'Fiches', url: '/fiches', href: 'fiches.html', desc: 'Recherche, filtres tag / équipe / isolées, barre latérale.' },
  { code: 'E7', name: 'Nouvelle fiche', url: '/fiches/nouvelle', href: 'fiche-nouvelle.html', desc: 'À la main, dictée ou collée ; titre unique dans l\'équipe.' },
  { code: 'E8', name: 'Fiche', url: '/fiches/[id]', href: 'fiche.html?id=13', desc: 'Liens, suggestions avec leur raison, duplication, suppression.' },
  { code: 'E9', name: 'Modifier une fiche', url: '/fiches/[id]/modifier', href: 'fiche-modifier.html?id=13', desc: 'Même formulaire, équipe non modifiable.' },
  { code: 'E10', name: 'Exporter', url: '/export', href: 'export.html', desc: 'Aperçu du dossier et vrai téléchargement du .zip.' },
  { code: 'E11', name: 'Équipes', url: '/admin/equipes', href: 'equipes.html', desc: 'Créer, renommer, supprimer (avec refus).' },
  { code: 'E12', name: 'Membres', url: '/admin/membres', href: 'membres.html', desc: 'Ajouter par e-mail, changer d\'équipe, rôles, dernier admin.' },
  { code: 'E13', name: 'Mon profil', url: '/profil', href: 'profil.html', desc: 'Prénom, nom, avatar en initiales.' }
];
PB.STATES = [
  { code: 'État', name: 'Dashboard vide', url: '/dashboard', href: 'dashboard.html?demo=vide', desc: 'Aucune fiche : compteurs à zéro et invitation à créer.' },
  { code: 'État', name: 'Liste vide', url: '/fiches', href: 'fiches.html?demo=vide', desc: 'Aucune fiche dans l\'équipe.' },
  { code: 'État', name: 'Aucun résultat', url: '/fiches', href: 'fiches.html?q=licorne', desc: 'La recherche ne trouve rien.' },
  { code: 'État', name: 'Fiches isolées', url: '/fiches', href: 'fiches.html?isolees=1', desc: 'Le lien « Relier n neurones isolés » du Dashboard.' },
  { code: 'État', name: 'Titre déjà utilisé', url: '/fiches/nouvelle', href: 'fiche-nouvelle.html?titre=Persona%20cliente%20type&vue=membre', desc: 'Vue membre Marketing : le titre existe déjà.' },
  { code: 'État', name: 'Suggestions : même tag + titre cité', url: '/fiches/[id]', href: 'fiche.html?id=20&vue=membre', desc: '« Campagne de rentrée » cite « Persona cliente type ».' },
  { code: 'État', name: 'Suggestion : même vidéo', url: '/fiches/[id]', href: 'fiche.html?id=21&vue=membre', desc: '« Format carrousel » a la même url_source que « Hooks Reels qui marchent ».' },
  { code: 'État', name: 'Fiche d\'une autre équipe', url: '/fiches/[id]', href: 'fiche.html?id=1&vue=membre', desc: 'Vue membre : « Fiche introuvable ».' },
  { code: 'État', name: 'Duplication', url: '/fiches/[id]', href: 'fiche.html?id=13&vue=admin', desc: 'Vue admin : « Dupliquer vers une autre équipe ».' },
  { code: 'État', name: 'Refus de suppression d\'une équipe', url: '/admin/equipes', href: 'equipes.html?vue=admin', desc: 'Supprimer une équipe qui a des fiches ou des membres.' },
  { code: 'État', name: 'E-mail inconnu / autre organisation / dernier admin', url: '/admin/membres', href: 'membres.html?vue=admin', desc: 'Les refus de l\'écran Membres.' },
  { code: 'État', name: 'Page admin en vue membre', url: '/admin/equipes', href: 'equipes.html?vue=membre', desc: 'Accès refusé pour un membre.' }
];
