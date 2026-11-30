/* PowerBrain — prototype. Logique commune à tous les écrans (sans serveur : tout est dans le navigateur). */
(function () {
  var KEY = 'pb-proto-data';
  var VIEW_KEY = 'pb-proto-view';
  var PB = window.PB = {};

  /* Couleurs : toujours des tokens CSS (style.css), jamais de valeur en dur. Ils changent avec le mode clair ou sombre. */
  PB.PAL = [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return 'var(--lobe-' + i + ')'; });
  PB.NO_TAG = 'var(--no-tag)';
  PB.HEAT = [0, 1, 2, 3, 4].map(function (i) { return 'var(--heat-' + i + ')'; });
  PB.ZONES = ['Frontal gauche', 'Frontal droit', 'Pariétal gauche', 'Pariétal droit', 'Temporal gauche', 'Temporal droit', 'Occipital gauche', 'Occipital droit'];
  PB.SRC = { main: 'Écrite', dictee: 'Dictée', colle: 'Collée', video: 'Vidéo' };
  PB.SRC_DB = { main: 'main', dictee: 'dictée', colle: 'collé', video: 'vidéo' };
  PB.SRC_COLOR = { main: 'var(--lobe-0)', dictee: 'var(--lobe-1)', colle: 'var(--lobe-2)', video: 'var(--lobe-3)' };
  /* Valeur actuelle d'un token (« var(--lobe-2) » ou « --lobe-2 ») : utile pour le canvas du cerveau */
  PB.css = function (v) { var n = String(v).replace(/^var\((--[\w-]+)\)$/, '$1'); return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); };
  /* Une couleur avec de la transparence, et un halo moins fort en mode clair (token --glow) */
  PB.mix = function (c, pct) { return 'color-mix(in srgb, ' + c + ' ' + pct + '%, transparent)'; };
  PB.glow = function (c, blur) { return '0 0 ' + (blur || 8) + 'px color-mix(in srgb, ' + c + ' var(--glow), transparent)'; };

  /* ---------- Mode clair / sombre ---------- */
  var THEME_KEY = 'pb-theme';
  PB.theme = function () { return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark'; };
  PB.applyTheme = function (t) {
    document.documentElement.setAttribute('data-theme', t);
    document.querySelectorAll('[data-theme-toggle]').forEach(PB.paintThemeButton);
    document.dispatchEvent(new CustomEvent('pb-theme', { detail: t }));
  };
  PB.setTheme = function (t) { try { localStorage.setItem(THEME_KEY, t); } catch (e) { /* stockage indisponible */ } PB.applyTheme(t); };
  var SUN = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"></path></svg>';
  var MOON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"></path></svg>';
  /* En mode sombre, le bouton montre le soleil (« passer en clair ») ; en mode clair, la lune. */
  PB.paintThemeButton = function (b) {
    var light = PB.theme() === 'light';
    b.innerHTML = light ? MOON : SUN;
    b.setAttribute('aria-label', light ? 'Passer en mode sombre' : 'Passer en mode clair');
    b.setAttribute('title', light ? 'Mode sombre' : 'Mode clair');
  };
  PB.themeButton = function () { return '<button type="button" class="theme-toggle" data-theme-toggle></button>'; };
  PB.bindThemeButtons = function (root) {
    (root || document).querySelectorAll('[data-theme-toggle]').forEach(function (b) {
      if (b.dataset.bound) return;
      b.dataset.bound = '1';
      PB.paintThemeButton(b);
      b.addEventListener('click', function () { PB.setTheme(PB.theme() === 'light' ? 'dark' : 'light'); });
    });
  };
  /* Tant que la personne n'a pas choisi, on suit le réglage de l'appareil, même s'il change pendant la visite */
  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-color-scheme: light)');
    var follow = function () { var saved = null; try { saved = localStorage.getItem(THEME_KEY); } catch (e) { /* rien */ } if (saved !== 'light' && saved !== 'dark') PB.applyTheme(mq.matches ? 'light' : 'dark'); };
    if (mq.addEventListener) mq.addEventListener('change', follow); else if (mq.addListener) mq.addListener(follow);
  }

  /* ---------- Données ---------- */
  PB.db = null;
  PB.load = function () {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) { var d = JSON.parse(raw); if (d && d.version === 3) { PB.db = d; return d; } }
    } catch (e) { /* données illisibles : on repart des exemples */ }
    PB.db = window.PB_DATA.seed();
    PB.save();
    return PB.db;
  };
  PB.save = function () { try { localStorage.setItem(KEY, JSON.stringify(PB.db)); } catch (e) { /* stockage indisponible */ } };
  PB.reset = function () { localStorage.removeItem(KEY); sessionStorage.clear(); PB.load(); };

  PB.qs = function (name) { return new URLSearchParams(location.search).get(name); };
  PB.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  /* ---------- Vue de démonstration (admin / membre) ---------- */
  PB.view = function () {
    var p = PB.qs('vue');
    if (p === 'admin' || p === 'membre') localStorage.setItem(VIEW_KEY, p);
    return localStorage.getItem(VIEW_KEY) === 'membre' ? 'membre' : 'admin';
  };
  PB.setView = function (v) { localStorage.setItem(VIEW_KEY, v); };
  PB.isAdmin = function () { return PB.me().role === 'admin'; };
  PB.me = function () {
    var id = PB.view() === 'membre' ? 'u-lea' : 'u-maimunah';
    return PB.user(id);
  };
  PB.user = function (id) { return PB.db.users.find(function (u) { return u.id === id; }); };
  PB.team = function (id) { return PB.db.teams.find(function (t) { return t.id === id; }); };
  PB.orgTeams = function () { return PB.db.teams.filter(function (t) { return t.orgId === PB.db.org.id; }).sort(function (a, b) { return a.nom.localeCompare(b.nom, 'fr'); }); };
  PB.orgUsers = function () { return PB.db.users.filter(function (u) { return u.orgId === PB.db.org.id; }); };

  /* ---------- Zones et couleurs ---------- */
  PB.zone = function (teamId) { return ((teamId % 8) + 8) % 8; };
  PB.teamColor = function (teamId) { return PB.PAL[PB.zone(teamId)]; };
  PB.synColor = function (teamId) { return PB.PAL[PB.zone(teamId) ^ 1]; };
  /* Couleur d'un tag : somme des codes des lettres du nom, modulo 8. Toujours la même couleur. */
  PB.tagIndex = function (name) { var s = 0; for (var i = 0; i < name.length; i++) s += name.charCodeAt(i); return s % 8; };
  PB.tagColor = function (name) { return name ? PB.PAL[PB.tagIndex(name)] : PB.NO_TAG; };

  /* ---------- Fiches visibles et droits ---------- */
  /* ?demo=vide montre l'état « aucune fiche » sans effacer les données */
  PB.demoEmpty = function () { return PB.qs('demo') === 'vide'; };
  PB.visibleFiches = function () {
    if (PB.demoEmpty()) return [];
    var me = PB.me();
    if (me.role === 'admin') {
      var ids = PB.orgTeams().map(function (t) { return t.id; });
      return PB.db.fiches.filter(function (f) { return ids.indexOf(f.teamId) >= 0; });
    }
    return PB.db.fiches.filter(function (f) { return f.teamId === me.teamId; });
  };
  PB.fiche = function (id) { return PB.db.fiches.find(function (f) { return f.id === id; }); };
  PB.canSee = function (f) { return !!f && PB.visibleFiches().some(function (x) { return x.id === f.id; }); };
  PB.canEdit = function (f) { var me = PB.me(); return PB.canSee(f) && (me.role === 'admin' || f.teamId === me.teamId); };
  PB.canDelete = function (f) { var me = PB.me(); return PB.canSee(f) && (me.role === 'admin' || f.auteurId === me.id); };

  /* ---------- Liens ---------- */
  PB.linksOf = function (id) {
    var out = [];
    PB.db.liens.forEach(function (l) { if (l.a === id) out.push(l.b); else if (l.b === id) out.push(l.a); });
    return out;
  };
  PB.isLinked = function (a, b) { var lo = Math.min(a, b), hi = Math.max(a, b); return PB.db.liens.some(function (l) { return l.a === lo && l.b === hi; }); };
  PB.addLink = function (a, b) {
    if (a === b || PB.isLinked(a, b)) return false;
    var A = PB.fiche(a), B = PB.fiche(b);
    if (!A || !B || A.teamId !== B.teamId) return false; /* règle : même équipe */
    PB.db.liens.push({ id: PB.db.nextLien++, a: Math.min(a, b), b: Math.max(a, b), created: Date.now() });
    PB.save(); return true;
  };
  PB.removeLink = function (a, b) {
    var lo = Math.min(a, b), hi = Math.max(a, b);
    PB.db.liens = PB.db.liens.filter(function (l) { return !(l.a === lo && l.b === hi); });
    PB.save();
  };
  PB.isolatedIds = function (fiches) {
    var set = {};
    PB.db.liens.forEach(function (l) { set[l.a] = 1; set[l.b] = 1; });
    return fiches.filter(function (f) { return !set[f.id]; }).map(function (f) { return f.id; });
  };
  PB.linksBetween = function (fiches) {
    var ids = {}; fiches.forEach(function (f) { ids[f.id] = 1; });
    return PB.db.liens.filter(function (l) { return ids[l.a] && ids[l.b]; });
  };

  /* ---------- Suggestions de liens (brief M7) ---------- */
  PB.titleCited = function (title, text) {
    if (!title || !text) return false;
    var esc = title.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    try { return new RegExp('(^|[^\\p{L}\\p{N}])' + esc + '(?=$|[^\\p{L}\\p{N}])', 'iu').test(text); }
    catch (e) { return text.toLowerCase().indexOf(title.toLowerCase()) >= 0; }
  };
  PB.suggestions = function (A) {
    var out = [];
    PB.db.fiches.forEach(function (B) {
      if (B.id === A.id || B.teamId !== A.teamId || PB.isLinked(A.id, B.id)) return;
      var reasons = [];
      var common = (A.tags || []).filter(function (t) { return (B.tags || []).indexOf(t) >= 0; });
      if (common.length) reasons.push({ kind: 'tag', label: 'même tag : ' + common[0], color: PB.tagColor(common[0]) });
      if (PB.titleCited(B.titre, A.contenu)) reasons.push({ kind: 'cite', label: 'citée dans le contenu' });
      else if (PB.titleCited(A.titre, B.contenu)) reasons.push({ kind: 'cite', label: 'cite cette fiche' });
      if (A.url && B.url && A.url.trim() === B.url.trim()) reasons.push({ kind: 'url', label: (A.source === 'video' || B.source === 'video' || /youtu/.test(A.url)) ? 'même vidéo' : 'même page' });
      if (reasons.length) out.push({ fiche: B, reasons: reasons });
    });
    out.sort(function (x, y) { return y.reasons.length - x.reasons.length || x.fiche.titre.localeCompare(y.fiche.titre, 'fr'); });
    return out;
  };

  /* ---------- Règles de titre ---------- */
  PB.norm = function (s) { return String(s || '').trim().toLowerCase(); };
  PB.titleTaken = function (title, teamId, exceptId) {
    var t = PB.norm(title);
    return PB.db.fiches.some(function (f) { return f.teamId === teamId && f.id !== exceptId && PB.norm(f.titre) === t; });
  };
  PB.copyTitle = function (title, teamId) {
    if (!PB.titleTaken(title, teamId)) return title;
    var c = title + ' (copie)';
    if (!PB.titleTaken(c, teamId)) return c;
    for (var n = 2; n < 999; n++) { c = title + ' (copie ' + n + ')'; if (!PB.titleTaken(c, teamId)) return c; }
    return c;
  };

  /* ---------- Formats ---------- */
  PB.words = function (s) { var m = String(s || '').trim().match(/[\p{L}\p{N}'’-]+/gu); return m ? m.length : 0; };
  PB.fmt = function (n) { return Number(n).toLocaleString('fr-FR'); };
  PB.fmtDate = function (ts) { return new Date(ts).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }); };
  PB.dayIndex = function (ts) {
    var a = new Date(); a.setHours(0, 0, 0, 0);
    var b = new Date(ts); b.setHours(0, 0, 0, 0);
    return Math.round((a - b) / 86400000);
  };
  PB.when = function (ts) { var d = PB.dayIndex(ts); return d <= 0 ? "aujourd'hui" : d === 1 ? 'hier' : 'il y a ' + d + ' j'; };
  PB.displayName = function (u) { if (!u) return 'Compte supprimé'; var n = ((u.prenom || '') + ' ' + (u.nom || '')).trim(); return n || u.email; };
  PB.initials = function (u) {
    var p = (u.prenom || '').trim(), n = (u.nom || '').trim();
    if (p || n) return ((p[0] || '') + (n[0] || '')).toUpperCase();
    return (u.email || '?')[0].toUpperCase();
  };

  /* ---------- Petits morceaux d'interface ---------- */
  PB.tagChip = function (name, removable) {
    return '<span class="tag"><span class="dot" style="background:' + PB.tagColor(name) + ';box-shadow:' + PB.glow(PB.tagColor(name)) + '"></span>' + PB.esc(name) +
      (removable ? '<button type="button" data-remove-tag="' + PB.esc(name) + '" aria-label="Retirer le tag ' + PB.esc(name) + '">×</button>' : '') + '</span>';
  };
  PB.badgeSrc = function (s) { return '<span class="badge badge-src-' + s + '">' + PB.SRC[s] + '</span>'; };
  PB.badgeRole = function (r) { return '<span class="badge badge-' + r + '">' + (r === 'admin' ? 'Admin' : 'Membre') + '</span>'; };
  PB.teamDot = function (teamId) { var c = PB.teamColor(teamId); return '<span class="dot" style="background:' + c + ';box-shadow:' + PB.glow(c) + '"></span>'; };

  PB.logo = function (size) {
    size = size || 46;
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 48 48" aria-hidden="true">' +
      '<path d="M23 9C20 5 14 5 12 9C8 9 5 13 6 17C3 19 3 24 6 26C5 30 8 34 12 34C13 38 18 40 22 38C22.7 37.6 23 37 23 36Z" style="fill:color-mix(in srgb, var(--violet-deep) 14%, transparent);stroke:var(--violet)" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<path d="M25 9C28 5 34 5 36 9C40 9 43 13 42 17C45 19 45 24 42 26C43 30 40 34 36 34C35 38 30 40 26 38C25.3 37.6 25 37 25 36Z" style="fill:color-mix(in srgb, var(--cyan) 12%, transparent);stroke:var(--cyan)" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<path d="M13 10C14 13 17 14 20 13M7 18C10 18 12 20 12 23M8 27C11 26 14 27 15 30M13 34C14 31 17 30 20 31M17 18C19 19 20 21 19 24" fill="none" style="stroke:var(--violet)" stroke-width="1.3" stroke-linecap="round"/>' +
      '<path d="M25 15H31L34 18M25 22H36M25 30H30L33 27M29 36V33" fill="none" style="stroke:var(--cyan)" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<circle cx="35" cy="18.8" r="1.9" style="fill:var(--green)"/><circle cx="37.5" cy="22" r="1.9" style="fill:var(--cyan)"/><circle cx="34" cy="26" r="1.9" style="fill:var(--green)"/><circle cx="29" cy="32" r="1.6" style="fill:var(--cyan)"/></svg>';
  };
  PB.brandHTML = function (size) {
    return PB.logo(size) + '<span class="brand-text"><span class="brand-name">POWER<b>BRAIN</b></span><span class="brand-sub">SYSTÈME NEURONAL DE SAVOIR</span></span>';
  };

  /* ---------- En-tête ---------- */
  PB.header = function (active) {
    var me = PB.me(), admin = me.role === 'admin';
    var link = function (href, label, key, cls) { return '<a href="' + href + '"' + (cls ? ' class="' + cls + '"' : '') + (active === key ? ' aria-current="page"' : '') + '>' + label + '</a>'; };
    var h = document.createElement('header');
    h.className = 'pb-header';
    h.innerHTML =
      '<a class="brand" href="dashboard.html" aria-label="PowerBrain, retour au Dashboard">' + PB.brandHTML(40) + '</a>' +
      '<span class="org-pill">' + PB.esc(PB.db.org.nom) + '</span>' +
      '<div class="header-menu" id="pb-header-menu">' +
      '<nav class="nav" aria-label="Navigation principale">' +
      link('dashboard.html', 'Dashboard', 'dashboard') + link('fiches.html', 'Fiches', 'fiches') + link('export.html', 'Exporter', 'export') +
      (admin ? link('equipes.html', 'Équipes', 'equipes', 'nav-admin') + link('membres.html', 'Membres', 'membres', 'nav-admin') : '') +
      '</nav>' +
      '<form class="header-search" role="search" action="fiches.html">' +
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" style="color:var(--link)" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="M21 21l-4-4"></path></svg>' +
      '<label class="sr-only" for="pb-search">Rechercher dans le cerveau</label>' +
      '<input id="pb-search" name="q" type="search" placeholder="Rechercher une fiche, un tag, un contenu…" value="' + PB.esc(active === 'fiches' ? (PB.qs('q') || '') : '') + '">' +
      '<span class="kbd">Ctrl K</span></form>' +
      '<div class="header-actions">' +
      '<a class="btn btn-violet" href="fiche-nouvelle.html?dicter=1"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="9" y="3" width="6" height="12" rx="3"></rect><path d="M5 11a7 7 0 0 0 14 0M12 18v3"></path></svg>Dicter</a>' +
      '<a class="btn btn-primary" href="fiche-nouvelle.html">+ Nouvelle fiche</a>' +
      '</div></div>' +
      PB.themeButton() +
      '<div class="avatar-wrap"><button type="button" class="avatar" aria-haspopup="true" aria-expanded="false" aria-label="Menu de ' + PB.esc(PB.displayName(me)) + '">' + PB.esc(PB.initials(me)) + '</button>' +
      '<div class="menu" role="menu"><div class="menu-head"><div style="font-weight:600">' + PB.esc(PB.displayName(me)) + '</div><div class="help">' + PB.esc(me.email) + '</div><div style="margin-top:6px">' + PB.badgeRole(me.role) + '</div></div>' +
      '<a role="menuitem" href="profil.html">Mon profil</a><a role="menuitem" href="connexion.html">Se déconnecter</a></div></div>' +
      '<button type="button" class="burger" aria-expanded="false" aria-controls="pb-header-menu" aria-label="Ouvrir le menu"><span></span><span></span><span></span></button>';
    document.body.insertBefore(h, document.body.firstChild);
    PB.bindThemeButtons(h);
    var burger = h.querySelector('.burger');
    burger.addEventListener('click', function () {
      var o = h.classList.toggle('open');
      burger.setAttribute('aria-expanded', o ? 'true' : 'false');
      burger.setAttribute('aria-label', o ? 'Fermer le menu' : 'Ouvrir le menu');
    });
    var btn = h.querySelector('.avatar'), menu = h.querySelector('.menu');
    btn.addEventListener('click', function (e) { e.stopPropagation(); var o = menu.classList.toggle('open'); btn.setAttribute('aria-expanded', o ? 'true' : 'false'); });
    document.addEventListener('click', function () { menu.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); });
    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); h.querySelector('#pb-search').focus(); }
      if (e.key === 'Escape') menu.classList.remove('open');
    });
  };

  /* ---------- Barre de démonstration (bascule admin / membre) ---------- */
  PB.demoBar = function () {
    var v = PB.view();
    var bar = document.createElement('div');
    bar.className = 'demo-bar';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Commandes du prototype');
    bar.innerHTML = '<strong>PROTOTYPE</strong>' +
      '<div class="segmented" role="group" aria-label="Vue de démonstration">' +
      '<button type="button" data-v="admin" aria-pressed="' + (v === 'admin') + '"><span class="l">Vue admin · Maimunah</span><span class="s">Admin</span></button>' +
      '<button type="button" data-v="membre" aria-pressed="' + (v === 'membre') + '"><span class="l">Vue membre · Léa (Marketing)</span><span class="s">Membre · Léa</span></button></div>' +
      '<button type="button" class="linklike" data-more aria-expanded="false">Plus</button>' +
      '<span class="more"><a href="index.html">Sommaire</a><a href="design-system.html">Design system</a>' +
      '<button type="button" class="linklike" data-reset>Réinitialiser les données</button></span>';
    document.body.appendChild(bar);
    /* Écrans sans en-tête (connexion, inscription, sommaire…) : le bouton soleil/lune flotte en haut à droite */
    if (!document.querySelector('[data-theme-toggle]')) {
      var tf = document.createElement('div'); tf.className = 'theme-float'; tf.innerHTML = PB.themeButton(); document.body.appendChild(tf);
    }
    PB.bindThemeButtons();
    bar.querySelectorAll('[data-v]').forEach(function (b) {
      b.addEventListener('click', function () {
        PB.setView(b.getAttribute('data-v'));
        var u = new URL(location.href); u.searchParams.delete('vue'); location.href = u.toString();
      });
    });
    bar.querySelector('[data-more]').addEventListener('click', function (e) {
      var o = bar.classList.toggle('open'); e.currentTarget.setAttribute('aria-expanded', o ? 'true' : 'false'); e.currentTarget.textContent = o ? 'Moins' : 'Plus';
    });
    bar.querySelector('[data-reset]').addEventListener('click', function () {
      PB.modal({
        title: 'Réinitialiser les données ?',
        body: '<p class="muted" style="margin:0">Les fiches, liens, équipes et membres reviennent aux exemples de Studio Nova. Tout ce que tu as créé dans le prototype est effacé.</p>',
        confirmLabel: 'Réinitialiser', danger: true,
        onConfirm: function () { PB.reset(); location.reload(); }
      });
    });
  };

  /* ---------- Notifications et fenêtres ---------- */
  PB.toast = function (msg, type) {
    var z = document.querySelector('.toast-zone');
    if (!z) { z = document.createElement('div'); z.className = 'toast-zone'; z.setAttribute('aria-live', 'polite'); document.body.appendChild(z); }
    var t = document.createElement('div');
    type = type || 'success';
    t.className = 'alert alert-' + type + ' toast';
    t.innerHTML = '<span class="ico" aria-hidden="true">' + (type === 'error' ? '!' : type === 'info' ? 'i' : '✓') + '</span><span>' + msg + '</span>';
    z.appendChild(t);
    setTimeout(function () { t.remove(); }, 4200);
  };
  PB.flash = function (msg, type) { sessionStorage.setItem('pb-flash', JSON.stringify({ msg: msg, type: type || 'success' })); };
  PB.showFlash = function () {
    var f = sessionStorage.getItem('pb-flash');
    if (f) { sessionStorage.removeItem('pb-flash'); var o = JSON.parse(f); PB.toast(o.msg, o.type); }
  };
  PB.modal = function (o) {
    var prev = document.activeElement;
    var bd = document.createElement('div');
    bd.className = 'modal-backdrop';
    bd.innerHTML = '<div class="modal' + (o.danger ? ' danger' : '') + '" role="dialog" aria-modal="true" aria-labelledby="pb-modal-title">' +
      '<h2 id="pb-modal-title">' + o.title + '</h2><div class="modal-body">' + (o.body || '') + '</div>' +
      '<div class="actions">' + (o.hideCancel ? '' : '<button type="button" class="btn btn-ghost" data-cancel>' + (o.cancelLabel || 'Annuler') + '</button>') +
      (o.confirmLabel ? '<button type="button" class="btn ' + (o.danger ? 'btn-danger-solid' : 'btn-primary') + '" data-ok>' + o.confirmLabel + '</button>' : '') + '</div></div>';
    document.body.appendChild(bd);
    function close() { bd.remove(); document.removeEventListener('keydown', key); if (prev && prev.focus) prev.focus(); }
    function key(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', key);
    bd.addEventListener('click', function (e) { if (e.target === bd) close(); });
    var c = bd.querySelector('[data-cancel]'); if (c) c.addEventListener('click', close);
    var ok = bd.querySelector('[data-ok]');
    if (ok) ok.addEventListener('click', function () { if (o.onConfirm && o.onConfirm(bd) === false) return; close(); });
    var first = bd.querySelector('input, select, textarea') || ok || c;
    if (first) first.focus();
    return { el: bd, close: close };
  };

  /* ---------- Barre latérale des fiches (M13) ---------- */
  PB.sidebar = function (el, activeId) {
    var fiches = PB.visibleFiches();
    var admin = PB.isAdmin();
    function byTag(list) {
      var groups = {}, none = [];
      list.forEach(function (f) {
        if (!f.tags || !f.tags.length) none.push(f);
        (f.tags || []).forEach(function (t) { (groups[t] = groups[t] || []).push(f); });
      });
      var names = Object.keys(groups).sort(function (a, b) { return a.localeCompare(b, 'fr'); });
      var html = '';
      names.forEach(function (t) {
        var items = groups[t].sort(function (a, b) { return a.titre.localeCompare(b.titre, 'fr'); });
        var open = items.some(function (f) { return f.id === activeId; });
        html += '<details' + (open ? ' open' : '') + '><summary><span class="dot" style="background:' + PB.tagColor(t) + '"></span>' + PB.esc(t) + '<span class="count">' + items.length + '</span></summary><ul>' +
          items.map(function (f) { return '<li><a href="fiche.html?id=' + f.id + '"' + (f.id === activeId ? ' aria-current="page"' : '') + '>' + PB.esc(f.titre) + '</a></li>'; }).join('') + '</ul></details>';
      });
      if (none.length) {
        var open2 = none.some(function (f) { return f.id === activeId; });
        html += '<details' + (open2 ? ' open' : '') + '><summary><span class="dot" style="background:' + PB.NO_TAG + '"></span>Sans tag<span class="count">' + none.length + '</span></summary><ul>' +
          none.map(function (f) { return '<li><a href="fiche.html?id=' + f.id + '"' + (f.id === activeId ? ' aria-current="page"' : '') + '>' + PB.esc(f.titre) + '</a></li>'; }).join('') + '</ul></details>';
      }
      return html;
    }
    /* Sur mobile et tablette, la barre latérale est repliable (design-system.md § 9) */
    var html = '<h2><button type="button" class="sidebar-toggle" aria-expanded="false">' + (admin ? 'Fiches par équipe et par tag' : 'Mes fiches par tag') + '<span class="chev" aria-hidden="true">▾</span></button></h2><div class="sidebar-body">';
    if (!fiches.length) html += '<p class="help">Aucune fiche pour l\'instant.</p>';
    else if (admin) {
      var active = activeId ? PB.fiche(activeId) : null;
      PB.orgTeams().forEach(function (t) {
        var list = fiches.filter(function (f) { return f.teamId === t.id; });
        if (!list.length) return;
        var open = active ? active.teamId === t.id : false;
        html += '<details class="team-group"' + (open ? ' open' : '') + '><summary>' + PB.teamDot(t.id) + PB.esc(t.nom) + '<span class="count">' + list.length + '</span></summary><div>' + byTag(list) + '</div></details>';
      });
    } else html += byTag(fiches);
    html += '</div>';
    el.classList.add('panel', 'violet', 'sidebar');
    el.setAttribute('aria-label', 'Fiches rangées par tag');
    el.innerHTML = html;
    var tg = el.querySelector('.sidebar-toggle');
    tg.addEventListener('click', function () { var o = el.classList.toggle('open'); tg.setAttribute('aria-expanded', o ? 'true' : 'false'); });
  };

  /* Démarrage commun */
  PB.load();
})();
