/* PowerBrain — prototype. Données d'exemple « Studio Nova » (fictives).
   Mêmes équipes et titres que docs/maquette-dashboard.html. Tout est calculé à partir de ces lignes,
   comme le fera l'application à partir de la base (tables Organisations, Equipes, Utilisateurs, Fiches, Liens). */
(function () {
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var TAGS = ['stratégie', 'process', 'clients', 'idées', 'outils', 'décisions', 'apprentissage', 'marque'];

  var TEAMS = [
    { id: 9, nom: 'Produit', titles: ['Roadmap T1', 'Retours utilisateurs', 'Design system', "Parcours d'inscription", 'Priorisation RICE', 'Spécs export Markdown', 'Tests utilisateurs', 'Principes du cerveau 3D', 'Glossaire produit', 'Backlog idées', 'Critères de qualité', 'Décision : une équipe par membre'] },
    { id: 3, nom: 'Marketing', titles: ['Persona cliente type', 'Calendrier éditorial', 'Ton de la marque', 'Hooks Reels qui marchent', 'Newsletter mensuelle', 'Heure idéale de publication', 'Charte Instagram', 'Campagne de rentrée', 'Format carrousel', 'Objet de mail qui convertit', 'Partenariats créateurs', 'Bilan campagne été'] },
    { id: 15, nom: 'Ventes', titles: ['Script de découverte', 'Objections fréquentes', 'Grille tarifaire', 'Pipeline T4', 'Relance J+3', 'Démo type', 'Cas client Atelier', 'Argumentaire vs Notion', 'Onboarding client', "Signaux d'achat", 'Remises autorisées', 'Process de devis'] },
    { id: 6, nom: 'Contenu', titles: ['Idées de vidéos', 'Masterclass SEO (transcription)', "Plan d'article pilier", "Banque d'accroches", 'Checklist publication', 'Tournage en 1 jour', 'Montage court format', 'Guide de style', 'Sujets tendance', 'Interview fondatrice', 'Recyclage de contenu', 'Mots-clés prioritaires'] },
    { id: 12, nom: 'Finance', titles: ['Budget 2027', 'Prévisionnel de trésorerie', "Coûts d'API IA", 'Notes de frais', 'Facturation récurrente', 'Seuil de rentabilité', 'Fournisseurs', 'Suivi de TVA', 'Subventions possibles', 'Clôture mensuelle', 'Prix de revient', 'Politique de remboursement'] },
    { id: 18, nom: 'Opérations', titles: ["Process d'onboarding", "Outils de l'équipe", "Règles d'accès", 'Automatisations Make', 'Réunion hebdo', 'Gestion des congés', 'Sauvegardes', 'Checklist départ', 'Registre RGPD', 'Support niveau 1', 'Modèles de documents', 'Rituel de rétro'] }
  ];

  /* Tags choisis à la main pour l'équipe Marketing (vue membre et scénario de test). */
  var MARKETING_TAGS = [
    ['clients', 'stratégie'], ['process', 'idées'], ['marque'], ['idées', 'apprentissage'], ['process'],
    ['décisions', 'outils'], ['marque', 'process'], ['stratégie', 'clients'], ['idées'], ['apprentissage', 'clients'],
    ['stratégie'], ['décisions']
  ];
  var MARKETING_SRC = ['main', 'main', 'dictee', 'video', 'main', 'colle', 'main', 'dictee', 'video', 'colle', 'main', 'dictee'];

  var POOL = {
    9: ['On garde ce qui aide l\'équipe à décider plus vite.', 'Chaque point est relié à un retour réel d\'utilisateur.', 'À revoir à chaque début de trimestre.', 'La règle : une idée par fiche, reliée à ce qu\'on sait déjà.', 'On mesure avant de changer quoi que ce soit.'],
    3: ['On parle comme à une amie : direct, chaleureux, concret.', 'Les formats courts marchent mieux le mardi et le jeudi.', 'Toujours finir par une seule action claire.', 'On teste deux versions, puis on garde la meilleure.', 'Les témoignages clients font deux fois plus de réponses.'],
    15: ['Écouter d\'abord, proposer ensuite.', 'On note chaque objection pour améliorer le script.', 'Un devis part dans les 24 heures.', 'Relancer sans insister : une question ouverte suffit.', 'Le prix se défend avec un cas client concret.'],
    6: ['Une vidéo = une seule idée forte.', 'On recycle chaque contenu en trois formats.', 'Le titre se teste avant le tournage.', 'Toujours sous-titrer : 80 % des vidéos sont vues sans le son.', 'On garde une banque d\'accroches à jour.'],
    12: ['Les chiffres sont vérifiés chaque fin de mois.', 'Toute dépense de plus de 500 € est validée à deux.', 'On sépare les coûts fixes et variables.', 'Les abonnements sont revus chaque trimestre.', 'On garde trois mois de trésorerie d\'avance.'],
    18: ['Tout process est écrit, puis testé par quelqu\'un de nouveau.', 'Un outil n\'entre que s\'il en remplace un autre.', 'Les accès sont retirés le jour du départ.', 'On automatise ce qui revient plus de trois fois.', 'La réunion hebdo dure 30 minutes, pas plus.']
  };

  var LINK_PATTERN = [[0, 1], [0, 2], [0, 4], [1, 3], [2, 3], [2, 5], [3, 6], [4, 7], [5, 8], [6, 9], [7, 10], [8, 9], [1, 5], [0, 6]];

  /* Citations voulues (règle « titre cité ») : [index de la fiche qui cite, index de la fiche citée] */
  var CITES = { 3: [[1, 4], [7, 0]], 9: [[0, 1]], 15: [[4, 0]], 6: [[2, 11]], 12: [[1, 0]], 18: [[0, 7]] };

  /* Même url_source (règle « même vidéo / même page ») */
  var SAME_URL = {
    3: { idx: [3, 8], url: 'https://www.youtube.com/watch?v=reels-formats-2026' },
    6: { idx: [1, 11], url: 'https://www.youtube.com/watch?v=masterclass-seo' }
  };

  var USERS = [
    { id: 'u-maimunah', email: 'maimunah@studionova.fr', prenom: 'Maimunah', nom: 'C.', role: 'admin', teamId: 9, orgId: 1 },
    { id: 'u-lea', email: 'lea@studionova.fr', prenom: 'Léa', nom: 'Martin', role: 'membre', teamId: 3, orgId: 1 },
    { id: 'u-yanis', email: 'yanis@studionova.fr', prenom: '', nom: '', role: 'membre', teamId: 3, orgId: 1 },
    { id: 'u-hugo', email: 'hugo@studionova.fr', prenom: 'Hugo', nom: 'Bernard', role: 'membre', teamId: 15, orgId: 1 },
    { id: 'u-ines', email: 'ines@studionova.fr', prenom: 'Inès', nom: 'Diallo', role: 'membre', teamId: 6, orgId: 1 },
    { id: 'u-tom', email: 'tom@studionova.fr', prenom: 'Tom', nom: 'Lefèvre', role: 'membre', teamId: 12, orgId: 1 },
    { id: 'u-sarah', email: 'sarah@studionova.fr', prenom: 'Sarah', nom: 'Benali', role: 'membre', teamId: 18, orgId: 1 },
    /* Comptes hors de Studio Nova, pour tester l'écran Membres */
    { id: 'u-nadia', email: 'nadia.k@exemple.fr', prenom: 'Nadia', nom: 'K.', role: 'membre', teamId: null, orgId: null },
    { id: 'u-karim', email: 'karim@atelier-lumen.fr', prenom: 'Karim', nom: 'Haddad', role: 'admin', teamId: 40, orgId: 2 }
  ];
  var AUTHOR = { 9: 'u-maimunah', 3: 'u-lea', 15: 'u-hugo', 6: 'u-ines', 12: 'u-tom', 18: 'u-sarah' };

  function seed() {
    var r = rng(20261130);
    var DAY = 86400000;
    var today = new Date(); today.setHours(10, 0, 0, 0);
    var fiches = [], liens = [], idByTeamIdx = {};
    var id = 1;
    TEAMS.forEach(function (t) {
      idByTeamIdx[t.id] = [];
      t.titles.forEach(function (title, i) {
        var g = id - 1;
        var day = Math.floor(Math.pow(r(), 1.7) * 126);
        if (g < 12) day = g;
        if (g >= 12 && g < 16) day = 0;
        var tags, source;
        if (t.id === 3) { tags = MARKETING_TAGS[i].slice(); source = MARKETING_SRC[i]; }
        else {
          var k = Math.floor(r() * 8); tags = [TAGS[k]];
          if (r() < 0.4) tags.push(TAGS[(k + 1 + Math.floor(r() * 7)) % 8]);
          var s = r(); source = s < 0.35 ? 'main' : s < 0.6 ? 'dictee' : s < 0.82 ? 'colle' : 'video';
        }
        var pool = POOL[t.id];
        var a = pool[Math.floor(r() * pool.length)], b = pool[Math.floor(r() * pool.length)];
        var contenu = title + ' : ' + a + (b !== a ? ' ' + b : '') + ' Fiche de l\'équipe ' + t.nom + '.';
        var url = '';
        if (source === 'video') url = 'https://www.youtube.com/watch?v=studionova-' + id;
        fiches.push({ id: id, titre: title, contenu: contenu, tags: tags, teamId: t.id, auteurId: AUTHOR[t.id], source: source, url: url, created: today.getTime() - day * DAY - Math.floor(r() * 6) * 3600000 });
        idByTeamIdx[t.id].push(id);
        id++;
      });
    });
    function f(teamId, idx) { var fid = idByTeamIdx[teamId][idx]; return fiches[fid - 1]; }
    Object.keys(CITES).forEach(function (tid) {
      CITES[tid].forEach(function (p) { var from = f(+tid, p[0]), to = f(+tid, p[1]); from.contenu += ' Voir aussi « ' + to.titre + ' ».'; });
    });
    Object.keys(SAME_URL).forEach(function (tid) {
      var o = SAME_URL[tid];
      o.idx.forEach(function (i) { var x = f(+tid, i); x.url = o.url; x.source = 'video'; });
    });
    var lid = 1;
    TEAMS.forEach(function (t) {
      LINK_PATTERN.forEach(function (p) {
        var A = idByTeamIdx[t.id][p[0]], B = idByTeamIdx[t.id][p[1]];
        var lo = Math.min(A, B), hi = Math.max(A, B);
        liens.push({ id: lid++, a: lo, b: hi, created: Math.max(fiches[lo - 1].created, fiches[hi - 1].created) + 3600000 });
      });
    });
    return {
      version: 3,
      org: { id: 1, nom: 'Studio Nova', created: new Date(2026, 6, 25, 9, 0, 0).getTime() },
      teams: TEAMS.map(function (t) { return { id: t.id, nom: t.nom, orgId: 1 }; }),
      otherTeams: [{ id: 40, nom: 'Atelier', orgId: 2 }],
      users: USERS.map(function (u) { return Object.assign({}, u); }),
      fiches: fiches,
      liens: liens,
      nextFiche: id,
      nextLien: lid,
      nextTeam: 21
    };
  }

  window.PB_DATA = { seed: seed, TAGS: TAGS, rng: rng };
})();
