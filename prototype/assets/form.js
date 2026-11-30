/* PowerBrain — prototype. Formulaire de fiche (création E7 et modification E9). */
(function () {
  var SAMPLE = "Idée de Reel : faire parler une cliente de son avant / après, en 30 secondes. On ouvre sur sa phrase la plus forte, puis on montre le résultat. À tester mardi.";

  PB.ficheForm = function (root, opts) {
    var f = opts.fiche || null, isNew = !f;
    var me = PB.me(), admin = PB.isAdmin();
    var tags = f ? (f.tags || []).slice() : [];
    var teamId = f ? f.teamId : me.teamId;
    root.innerHTML =
      '<form class="panel stack" novalidate>' +
      '<div class="field" id="f-titre"><label for="titre">Titre <span class="req">*</span></label>' +
      '<input class="input" id="titre" name="titre" maxlength="140" autocomplete="off" placeholder="Une idée = une fiche. Ex. : Objections fréquentes">' +
      '<span class="field-error" id="titre-err" role="alert"></span></div>' +
      (isNew && admin ? '<div class="field"><label for="equipe">Équipe</label><select class="select" id="equipe"></select><span class="help">En tant qu\'admin, tu peux créer une fiche dans n\'importe quelle équipe.</span></div>'
        : '<div class="field"><span class="label">Équipe</span><span class="row" style="gap:8px">' + PB.teamDot(teamId) + PB.esc(PB.team(teamId).nom) + (isNew ? '' : '<span class="help">Une fiche ne change jamais d\'équipe.</span>') + '</span></div>') +
      '<div class="field"><div class="row-between"><label for="contenu">Contenu</label>' +
      '<button type="button" class="btn btn-violet btn-sm" id="dicter" aria-pressed="false"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="9" y="3" width="6" height="12" rx="3"></rect><path d="M5 11a7 7 0 0 0 14 0M12 18v3"></path></svg><span>Dicter</span></button></div>' +
      '<div id="dictee-msg"></div>' +
      '<textarea class="textarea" id="contenu" placeholder="Écris, dicte ou colle ici : une conversation avec l\'IA, une transcription de vidéo…"></textarea>' +
      '<span class="help" id="mots">0 mot</span></div>' +
      '<div class="field"><label for="tag-input">Tags</label><div class="tags-input" id="tags-box"><input id="tag-input" placeholder="Ajoute un tag puis Entrée" autocomplete="off" list="tags-list"></div>' +
      '<datalist id="tags-list"></datalist><span class="help">Le premier tag donne la couleur de la fiche en mode « Par tag ».</span></div>' +
      '<fieldset class="field" style="border:0;padding:0;margin:0"><legend class="label" style="margin-bottom:6px">Source <span class="req">*</span></legend><div class="radio-pills">' +
      ['main', 'dictee', 'colle', 'video'].map(function (s) { return '<label><input type="radio" name="source" value="' + s + '"><span class="dot" style="background:' + PB.SRC_COLOR[s] + '"></span><span>' + { main: 'À la main', dictee: 'Dictée', colle: 'Collé', video: 'Vidéo' }[s] + '</span></label>'; }).join('') + '</div></fieldset>' +
      '<div class="field"><label for="url">Lien web (url_source) <span class="help">— facultatif</span></label><input class="input" id="url" type="url" placeholder="https://… (vidéo, article)"></div>' +
      '<div class="row" style="justify-content:flex-end"><a class="btn btn-ghost" href="' + (opts.cancelHref || 'dashboard.html') + '">Annuler</a><button type="submit" class="btn btn-primary">' + (isNew ? 'Enregistrer la fiche' : 'Enregistrer les modifications') + '</button></div>' +
      '</form>';
    var $ = function (s) { return root.querySelector(s); };
    var form = $('form'), titre = $('#titre'), contenu = $('#contenu'), url = $('#url'), box = $('#tags-box'), tagIn = $('#tag-input');
    if (isNew && admin) {
      $('#equipe').innerHTML = PB.orgTeams().map(function (t) { return '<option value="' + t.id + '">' + PB.esc(t.nom) + '</option>'; }).join('');
      $('#equipe').value = String(teamId);
      $('#equipe').addEventListener('change', function () { teamId = +$('#equipe').value; checkTitle(); });
    }
    var allTags = {}; PB.visibleFiches().forEach(function (x) { (x.tags || []).forEach(function (t) { allTags[t] = 1; }); });
    $('#tags-list').innerHTML = Object.keys(allTags).sort().map(function (t) { return '<option value="' + PB.esc(t) + '">'; }).join('');
    function setSource(s) { form.querySelectorAll('input[name=source]').forEach(function (r) { r.checked = r.value === s; }); }
    function getSource() { var r = form.querySelector('input[name=source]:checked'); return r ? r.value : 'main'; }
    if (f) { titre.value = f.titre; contenu.value = f.contenu; url.value = f.url || ''; setSource(f.source); } else setSource('main');
    function countWords() { var n = PB.words(contenu.value); $('#mots').textContent = PB.fmt(n) + (n > 1 ? ' mots' : ' mot'); }
    contenu.addEventListener('input', countWords);
    contenu.addEventListener('paste', function () { if (getSource() === 'main' && !contenu.value.trim()) setTimeout(function () { setSource('colle'); }, 0); });
    countWords();

    function renderTags() {
      box.querySelectorAll('.tag').forEach(function (n) { n.remove(); });
      tags.forEach(function (t) { tagIn.insertAdjacentHTML('beforebegin', PB.tagChip(t, true)); });
    }
    function addTag(v) {
      v = v.trim().replace(/^#/, '').toLowerCase();
      if (v && tags.indexOf(v) < 0) tags.push(v);
      tagIn.value = ''; renderTags();
    }
    tagIn.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag(tagIn.value); }
      if (e.key === 'Backspace' && !tagIn.value && tags.length) { tags.pop(); renderTags(); }
    });
    tagIn.addEventListener('change', function () { if (allTags[tagIn.value.trim()]) addTag(tagIn.value); });
    tagIn.addEventListener('blur', function () { if (tagIn.value.trim()) addTag(tagIn.value); });
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-remove-tag]');
      if (b) { tags = tags.filter(function (t) { return t !== b.getAttribute('data-remove-tag'); }); renderTags(); }
      else tagIn.focus();
    });
    renderTags();

    /* ---- Titre : obligatoire et unique dans l'équipe ---- */
    function showErr(msg) { $('#f-titre').classList.toggle('has-error', !!msg); $('#titre-err').innerHTML = msg ? '<span aria-hidden="true">!</span> ' + msg : ''; titre.setAttribute('aria-invalid', msg ? 'true' : 'false'); }
    function checkTitle(strict) {
      var v = titre.value.trim();
      if (!v) { if (strict) showErr('Le titre est obligatoire.'); else showErr(''); return false; }
      if (PB.titleTaken(v, teamId, f ? f.id : null)) {
        var other = PB.db.fiches.find(function (x) { return x.teamId === teamId && PB.norm(x.titre) === PB.norm(v) && (!f || x.id !== f.id); });
        showErr('Une fiche « ' + PB.esc(other.titre) + ' » existe déjà dans l\'équipe ' + PB.esc(PB.team(teamId).nom) + '. Choisis un autre titre. <a href="fiche.html?id=' + other.id + '">Voir la fiche</a>');
        return false;
      }
      showErr(''); return true;
    }
    titre.addEventListener('input', function () { checkTitle(false); });

    /* ---- Dictée du navigateur ---- */
    var rec = null, simTimer = null, btn = $('#dicter'), msg = $('#dictee-msg');
    function setListening(on) { btn.setAttribute('aria-pressed', on ? 'true' : 'false'); btn.querySelector('span').textContent = on ? 'Arrêter la dictée' : 'Dicter'; btn.style.boxShadow = on ? PB.glow('var(--violet-deep)', 24) : ''; }
    function simulate() {
      msg.innerHTML = '<div class="alert alert-info" style="margin-bottom:8px"><span class="ico">i</span><span>Démo : dictée simulée. Dans l\'application, c\'est ta voix qui écrit ici.</span></div>';
      setSource('dictee'); setListening(true);
      var start = contenu.value ? contenu.value.replace(/\s*$/, ' ') : '', i = 0;
      simTimer = setInterval(function () {
        i += 3; contenu.value = start + SAMPLE.slice(0, i); countWords();
        if (i >= SAMPLE.length) { clearInterval(simTimer); simTimer = null; setListening(false); }
      }, 40);
    }
    var prevSource = null;
    function unsupported(reason) {
      setListening(false);
      if (prevSource) { setSource(prevSource); prevSource = null; }
      msg.innerHTML = '<div class="alert alert-error" style="margin-bottom:8px"><span class="ico">!</span><span>' + reason + ' Tu peux écrire ton texte à la main. <button type="button" class="btn btn-ghost btn-sm" id="sim" style="margin-left:6px">Simuler une dictée (démo)</button></span></div>';
      $('#sim').addEventListener('click', simulate);
    }
    function start() {
      var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) { unsupported('Ton navigateur ne gère pas la dictée.'); return; }
      try {
        rec = new SR(); rec.lang = 'fr-FR'; rec.continuous = true; rec.interimResults = false;
        var base = contenu.value;
        rec.onresult = function (e) {
          var txt = ''; for (var k = 0; k < e.results.length; k++) txt += e.results[k][0].transcript;
          contenu.value = (base ? base.replace(/\s*$/, ' ') : '') + txt.trim(); countWords();
        };
        rec.onerror = function (e) { rec = null; unsupported(e.error === 'not-allowed' ? 'Le micro n\'est pas autorisé dans ce navigateur.' : 'La dictée n\'a pas pu démarrer.'); };
        rec.onend = function () { rec = null; prevSource = null; setListening(false); };
        prevSource = getSource();
        rec.start(); setSource('dictee'); setListening(true);
        msg.innerHTML = '<div class="alert alert-info" style="margin-bottom:8px"><span class="ico">i</span><span>Parle : ton texte s\'écrit dans le contenu. Clique sur « Arrêter la dictée » quand tu as fini.</span></div>';
      } catch (err) { unsupported('La dictée n\'a pas pu démarrer.'); }
    }
    btn.addEventListener('click', function () {
      if (rec) { rec.stop(); return; }
      if (simTimer) { clearInterval(simTimer); simTimer = null; setListening(false); return; }
      start();
    });
    if (opts.autoDictate) setTimeout(start, 300);

    /* ---- Enregistrer ---- */
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (tagIn.value.trim()) addTag(tagIn.value);
      if (!checkTitle(true)) { titre.focus(); return; }
      var data = { titre: titre.value.trim(), contenu: contenu.value.trim(), tags: tags.slice(), source: getSource(), url: url.value.trim() };
      if (isNew) {
        var nf = Object.assign({ id: PB.db.nextFiche++, teamId: teamId, auteurId: me.id, created: Date.now() }, data);
        PB.db.fiches.push(nf); PB.save();
        sessionStorage.setItem('pb-born', String(nf.id));
        PB.flash('Fiche « ' + PB.esc(nf.titre) + ' » créée. Un nouveau neurone est né dans ton cerveau.');
        location.href = 'fiche.html?id=' + nf.id;
      } else {
        Object.assign(f, data); PB.save();
        PB.flash('Modifications enregistrées.');
        location.href = 'fiche.html?id=' + f.id;
      }
    });
    if (opts.prefillTitle) { titre.value = opts.prefillTitle; checkTitle(false); }
    titre.focus();
  };
})();
