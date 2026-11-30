/* PowerBrain — prototype. Le cerveau 3D, repris de docs/maquette-dashboard.html (Canvas 2D, projection maison).
   Ajouts du prototype : vraies données (fiches visibles, liens), filtres Tag / Équipe, couleur d'un tag calculée,
   lobe partagé avant / arrière (vue admin), focus sur une fiche, flash de naissance. */
(function () {
  var HX = 0.47, RA = 0.52, RB = 0.6, RC = 0.95;
  function inside(x, y, z, k) {
    if (Math.abs(x) < 0.05 || y < -0.5) return false;
    for (var s = -1; s <= 1; s += 2) {
      var v = Math.pow((x - HX * s) / RA, 2) + Math.pow(y / RB, 2) + Math.pow(z / RC, 2);
      if (v <= k) return true;
    }
    return false;
  }
  function zoneOf(x, y, z) {
    var side = x < 0 ? 0 : 1;
    var lobe = z > 0.32 ? 0 : (z < -0.42 ? 3 : (y >= -0.02 ? 1 : 2));
    return lobe * 2 + side;
  }
  function sampleIn(rnd, zone, k, zr) {
    for (var a = 0; a < 12000; a++) {
      var x = rnd() * 2 - 1, y = rnd() * 1.2 - 0.6, z = rnd() * 2 - 1;
      if (inside(x, y, z, k) && zoneOf(x, y, z) === zone && (!zr || (z >= zr[0] && z <= zr[1]))) return [x, y, z];
    }
    return [0, 0, 0];
  }
  function near(list, arr, i) {
    var n = arr[i];
    return list.filter(function (j) { return j !== i; }).sort(function (p, q) {
      var a = arr[p], b = arr[q];
      return (Math.pow(a.x - n.x, 2) + Math.pow(a.y - n.y, 2) + Math.pow(a.z - n.z, 2)) - (Math.pow(b.x - n.x, 2) + Math.pow(b.y - n.y, 2) + Math.pow(b.z - n.z, 2));
    });
  }

  /* Partie fixe : coque, plis, neurones décoratifs (forme fixe, aucune donnée de la base). */
  var STATIC = null;
  function buildStatic() {
    if (STATIC) return STATIC;
    var rnd = window.PB_DATA.rng(20261130);
    var decor = [], dedges = [], seen = {};
    function addTo(list, a, b) {
      if (a === b) return;
      var key = a < b ? a + '-' + b : b + '-' + a;
      if (seen[key]) return; seen[key] = 1;
      list.push({ a: a, b: b, phase: rnd(), speed: 0.5 + rnd() * 0.9 });
    }
    for (var z = 0; z < 8; z++) {
      var start = decor.length;
      for (var n = 0; n < 13; n++) {
        var p = sampleIn(rnd, z, 0.68);
        decor.push({ x: p[0], y: p[1], z: p[2], zone: z, deg: 0, flash: 0, sx: 0, sy: 0, sp: 1, sz: 0 });
      }
      var list = []; for (var i = start; i < decor.length; i++) list.push(i);
      list.forEach(function (i) {
        var others = near(list, decor, i);
        var k = 1 + (rnd() < 0.6 ? 1 : 0);
        for (var m = 0; m < k; m++) addTo(dedges, i, others[m]);
      });
    }
    dedges.forEach(function (e) { decor[e.a].deg++; decor[e.b].deg++; });
    var shell = [];
    function pushPt(x, y, z, nx, ny, nz, zone) {
      var L = Math.hypot(nx, ny, nz) || 1;
      shell.push({ x: x, y: y, z: z, nx: nx / L, ny: ny / L, nz: nz / L, zone: zone, sx: 0, sy: 0, sp: 1, sz: 0, rim: 0 });
    }
    function fold(ux, uy, uz) { return 1 + 0.055 * Math.sin(13 * ux + 4 * uz) * Math.cos(10 * uy + 6 * uz) + 0.03 * Math.sin(21 * uz + 7 * uy); }
    [-1, 1].forEach(function (s) {
      for (var n = 0; n < 2000; n++) {
        var ux = rnd() + rnd() + rnd() - 1.5, uy = rnd() + rnd() + rnd() - 1.5, uz = rnd() + rnd() + rnd() - 1.5;
        var L = Math.hypot(ux, uy, uz) || 1; ux /= L; uy /= L; uz /= L;
        var f = fold(ux, uy, uz);
        var x = HX * s + RA * f * ux, y = RB * f * uy, z = RC * f * uz;
        if (Math.abs(x) < 0.04 || y < -0.5) continue;
        if (Math.pow((x + HX * s) / RA, 2) + Math.pow(y / RB, 2) + Math.pow(z / RC, 2) < 0.98) continue;
        pushPt(x, y, z, (x - HX * s) / (RA * RA), y / (RB * RB), z / (RC * RC), zoneOf(x, y, z));
      }
      for (var c = 0; c < 420; c++) {
        var vx = rnd() * 2 - 1, vy = rnd() * 2 - 1, vz = rnd() * 2 - 1;
        var M = Math.hypot(vx, vy, vz) || 1; vx /= M; vy /= M; vz /= M;
        var g = 1 + 0.06 * Math.sin(18 * vy);
        var cx = 0.21 * s, cy = -0.47, cz = -0.66;
        var px = cx + 0.24 * g * vx, py = cy + 0.15 * g * vy, pz = cz + 0.24 * g * vz;
        if (inside(px, py, pz, 1)) continue;
        pushPt(px, py, pz, vx, vy, vz, s < 0 ? 6 : 7);
      }
    });
    for (var t = 0; t < 260; t++) {
      var a = rnd() * Math.PI * 2, h = rnd();
      var ty = -0.42 - h * 0.5, tz = -0.3 - h * 0.12, r = 0.095 - h * 0.02;
      pushPt(Math.cos(a) * r, ty, tz + Math.sin(a) * r, Math.cos(a), 0, Math.sin(a), -1);
    }
    var sulci = [];
    [-1, 1].forEach(function (s) {
      for (var c = 0; c < 30; c++) {
        var th = rnd() * Math.PI * 2, ph = (rnd() - 0.5) * Math.PI * 0.9;
        var dth = (rnd() - 0.5) * 0.12, dph = (rnd() - 0.5) * 0.12;
        var pts = [];
        for (var k = 0; k < 26; k++) {
          dth += (rnd() - 0.5) * 0.05; dph += (rnd() - 0.5) * 0.05;
          th += dth; ph = Math.max(-1.3, Math.min(1.3, ph + dph));
          var ux = Math.cos(ph) * Math.cos(th), uy = Math.sin(ph), uz = Math.cos(ph) * Math.sin(th);
          var f = fold(ux, uy, uz) * 0.995;
          var x = HX * s + RA * f * ux, y = RB * f * uy, z = RC * f * uz;
          if (Math.abs(x) < 0.05 || y < -0.48) break;
          if (Math.pow((x + HX * s) / RA, 2) + Math.pow(y / RB, 2) + Math.pow(z / RC, 2) < 1) break;
          pts.push({ x: x, y: y, z: z, nx: (x - HX * s) / (RA * RA), ny: y / (RB * RB), nz: z / (RC * RC), sx: 0, sy: 0, sp: 1, sz: 0 });
        }
        if (pts.length > 4) sulci.push({ pts: pts, zone: zoneOf(pts[0].x, pts[0].y, pts[0].z) });
      }
    });
    /* Étendue avant / arrière de chaque zone, pour le lobe partagé */
    var zr = [];
    for (var zz = 0; zz < 8; zz++) {
      var lo = 9, hi = -9, rr = window.PB_DATA.rng(500 + zz);
      for (var q = 0; q < 160; q++) { var pp = sampleIn(rr, zz, 0.68); lo = Math.min(lo, pp[2]); hi = Math.max(hi, pp[2]); }
      zr.push([lo, hi]);
    }
    STATIC = { decor: decor, dedges: dedges, shell: shell, sulci: sulci, zr: zr };
    return STATIC;
  }

  function hex(h, a) { var v = parseInt(h.slice(1), 16); return 'rgba(' + ((v >> 16) & 255) + ',' + ((v >> 8) & 255) + ',' + (v & 255) + ',' + a + ')'; }

  window.PB_Brain = function (canvas, opts) {
    opts = opts || {};
    var PB = window.PB, S0 = buildStatic();
    var me = PB.me(), admin = me.role === 'admin';
    var ownZone = admin ? -2 : PB.zone(me.teamId);
    var orgTeams = PB.orgTeams();
    var teamZones = {};
    orgTeams.forEach(function (t) { var z = PB.zone(t.id); (teamZones[z] = teamZones[z] || []).push(t.id); });

    /* Vraies fiches visibles */
    var nodes = [], index = {};
    PB.visibleFiches().forEach(function (f) {
      var zone = PB.zone(f.teamId), zr = null;
      if (admin && teamZones[zone] && teamZones[zone].length > 1) {
        var ids = teamZones[zone].slice().sort(function (a, b) { return a - b; });
        var k = ids.indexOf(f.teamId), n = ids.length, R = S0.zr[zone];
        var span = (R[1] - R[0]) / n;
        zr = [R[1] - (k + 1) * span, R[1] - k * span]; /* le plus petit id prend l'avant (z le plus grand) */
      }
      var p = sampleIn(window.PB_DATA.rng(7919 * f.id + 13), zone, 0.68, zr);
      index[f.id] = nodes.length;
      nodes.push({ id: f.id, f: f, x: p[0], y: p[1], z: p[2], zone: zone, deg: 0, flash: 0, sx: 0, sy: 0, sp: 1, sz: 0, i: nodes.length });
    });
    var edges = [];
    var r2 = window.PB_DATA.rng(99);
    PB.db.liens.forEach(function (l) {
      if (index[l.a] === undefined || index[l.b] === undefined) return;
      edges.push({ a: index[l.a], b: index[l.b], phase: r2(), speed: 0.5 + r2() * 0.9 });
    });
    var adj = nodes.map(function () { return []; });
    edges.forEach(function (e, ei) { nodes[e.a].deg++; nodes[e.b].deg++; adj[e.a].push(ei); adj[e.b].push(ei); });

    var st = function () { return opts.getState ? opts.getState() : { mode: 'equipe', tag: '', team: '' }; };
    function passes(n) {
      var s = st();
      if (s.tag && (n.f.tags || []).indexOf(s.tag) < 0) return false;
      if (s.team && String(n.f.teamId) !== String(s.team)) return false;
      return true;
    }
    function decorZone(z) { return admin ? !teamZones[z] : z !== ownZone; }
    /* Couleurs du cerveau : lues dans les tokens CSS (style.css), relues quand on passe en clair ou en sombre */
    var T = {};
    function loadTheme() {
      T.pal = PB.PAL.map(PB.css);
      T.noTag = PB.css('--no-tag'); T.stem = PB.css('--brain-stem'); T.tagSyn = PB.css('--brain-tag-syn');
      T.core = PB.css('--brain-core'); T.halo = PB.css('--brain-halo'); T.tip = PB.css('--brain-tip');
      T.text = PB.css('--text'); T.text2 = PB.css('--text-2'); T.shadow = PB.css('--brain-shadow');
      T.blend = PB.css('--brain-blend') || 'lighter';
      T.glow = parseFloat(PB.css('--brain-glow')) || 1;      /* force des halos (plus doux en clair) */
      T.shellSize = parseFloat(PB.css('--brain-shell-size')) || 1;   /* coque : plus fine en clair… */
      T.shellAlpha = parseFloat(PB.css('--brain-shell-alpha')) || 1; /* …et plus foncée */
      T.light = T.blend !== 'lighter';
    }
    function tagHex(name) { return name ? T.pal[PB.tagIndex(name)] : T.noTag; }
    function colorOf(n) {
      var m = st().mode;
      if (m === 'unie') return T.pal[0];
      if (m === 'tag') return tagHex((n.f.tags || [])[0]);
      return T.pal[n.zone];
    }
    function synOf(n) {
      var m = st().mode;
      if (m === 'unie') return T.pal[1];
      if (m === 'tag') return T.tagSyn;
      return T.pal[n.zone ^ 1];
    }

    var self = {}, ctx = canvas.getContext('2d');
    var rotY = 1.35, rotX = -0.28, last = performance.now(), nextFire = 0, nextDecor = 0, pulses = [], hover = -1, idleUntil = 0, sel = null, raf = 0, ring = null;
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var sprites = {};
    /* Halos pré-dessinés, un par couleur. En mode clair, ils sont plus doux (token --brain-glow). */
    function buildSprites() {
      sprites = {};
      T.pal.concat([T.core, T.stem, T.tagSyn, T.noTag]).forEach(function (c) {
        if (sprites[c]) return;
        var s = document.createElement('canvas'); s.width = s.height = 64;
        var g = s.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32), k = T.glow;
        gr.addColorStop(0, hex(c, 0.95 * k)); gr.addColorStop(0.2, hex(c, 0.5 * k)); gr.addColorStop(0.5, hex(c, 0.14 * k)); gr.addColorStop(1, hex(c, 0));
        g.fillStyle = gr; g.fillRect(0, 0, 64, 64); sprites[c] = s;
      });
    }
    loadTheme(); buildSprites();
    function onTheme() { loadTheme(); buildSprites(); }
    document.addEventListener('pb-theme', onTheme);
    var W = 0, H = 0, dpr = 1;
    function resize() {
      var r = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(r.width * dpr)); canvas.height = Math.max(1, Math.round(r.height * dpr));
      W = r.width; H = r.height;
    }
    resize();
    var ro = window.ResizeObserver ? new ResizeObserver(resize) : null;
    if (ro) ro.observe(canvas); else window.addEventListener('resize', resize);

    var touch = false; /* au doigt, la zone de toucher d'un neurone est plus large (design-system.md § 9) */
    function pick(x, y) {
      var R = touch ? 26 : 16, best = -1, bd = R * R;
      nodes.forEach(function (n, i) {
        if (!passes(n)) return;
        var d = Math.pow(n.sx - x, 2) + Math.pow(n.sy - y, 2);
        if (d < bd) { bd = d; best = i; }
      });
      return best;
    }
    function fire(i, depth) {
      nodes[i].flash = 1;
      if (depth <= 0) return;
      adj[i].forEach(function (ei) {
        var e = edges[ei], to = e.a === i ? e.b : e.a;
        if (pulses.length < 70) pulses.push({ from: i, to: to, t: 0, depth: depth - 1 });
      });
    }
    var drag = null;
    function pos(e) { var r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    canvas.addEventListener('pointerdown', function (e) { touch = e.pointerType === 'touch'; var p = pos(e); drag = { x: p[0], y: p[1], moved: 0 }; idleUntil = performance.now() + 2500; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; });
    canvas.addEventListener('pointermove', function (e) {
      var p = pos(e);
      if (drag) {
        var dx = p[0] - drag.x, dy = p[1] - drag.y;
        drag.moved += Math.abs(dx) + Math.abs(dy);
        rotY += dx * 0.008; rotX = Math.max(-1.2, Math.min(1.2, rotX + dy * 0.006));
        drag.x = p[0]; drag.y = p[1]; idleUntil = performance.now() + 2500;
      } else if (e.pointerType !== 'touch') { touch = false; hover = pick(p[0], p[1]); canvas.style.cursor = hover >= 0 ? 'pointer' : 'grab'; }
    });
    canvas.addEventListener('pointerup', function (e) {
      if (!drag) return;
      var p = pos(e);
      if (drag.moved < 5) { var i = pick(p[0], p[1]); self.select(i >= 0 ? nodes[i].id : null, true); }
      drag = null; canvas.style.cursor = 'grab';
      if (touch) hover = -1; /* pas de survol au doigt */
    });
    canvas.addEventListener('pointercancel', function () { drag = null; });
    canvas.addEventListener('pointerleave', function () { if (!drag) hover = -1; });

    self.select = function (id, fromCanvas) {
      var i = id == null ? -1 : (index[id] !== undefined ? index[id] : -1);
      sel = i >= 0 ? i : null;
      if (i >= 0) fire(i, 3);
      if (opts.onSelect) opts.onSelect(i >= 0 ? nodes[i].f : null, nodes[i] ? nodes[i].deg : 0, fromCanvas);
    };
    self.face = function (id) {
      var i = index[id]; if (i === undefined) return;
      var n = nodes[i]; rotY = Math.atan2(n.x, -n.z); rotX = -0.2; idleUntil = performance.now() + 4000;
    };
    self.birth = function (id) {
      var i = index[id]; if (i === undefined) return;
      self.face(id); nodes[i].flash = 1; ring = { i: i, t: 0 }; fire(i, 3);
    };
    self.stats = function () {
      var vis = nodes.filter(passes);
      return { neurones: vis.length };
    };
    self.destroy = function () { cancelAnimationFrame(raf); if (ro) ro.disconnect(); document.removeEventListener('pb-theme', onTheme); };

    function frame(now) {
      if (!W || !H) { raf = requestAnimationFrame(frame); return; }
      var dt = Math.min(50, now - last); last = now;
      var s = st(), unie = s.mode === 'unie';
      if (!reduced && !(idleUntil && now < idleUntil)) rotY += 0.00014 * dt;
      var cx = W / 2, cy = H / 2, S = Math.min(W * 0.36, H * 0.5);
      if (opts.stage) {
        var r = opts.stage.getBoundingClientRect(), c = canvas.getBoundingClientRect();
        cx = r.left - c.left + r.width / 2; cy = r.top - c.top + r.height / 2 + 6;
        S = Math.max(150, Math.min(r.width * 0.44, r.height * 0.62, opts.maxScale || 400));
      }
      var ca = Math.cos(rotY), sa = Math.sin(rotY), cb = Math.cos(rotX), sb = Math.sin(rotX);
      function proj(o) {
        var x1 = o.x * ca + o.z * sa, z1 = -o.x * sa + o.z * ca;
        var y2 = o.y * cb - z1 * sb, z2 = o.y * sb + z1 * cb;
        var p = 3.2 / (3.2 + z2);
        o.sx = cx + x1 * S * p; o.sy = cy - y2 * S * p; o.sp = p; o.sz = z2;
        if (o.nx !== undefined) { var nz1 = -o.nx * sa + o.nz * ca; o.rim = 1 - Math.abs(o.ny * sb + nz1 * cb); }
      }
      S0.shell.forEach(proj); nodes.forEach(proj); S0.decor.forEach(proj);
      S0.sulci.forEach(function (q) { q.pts.forEach(proj); });
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      var halo = ctx.createRadialGradient(cx, cy, S * 0.1, cx, cy, S * 1.25);
      halo.addColorStop(0, hex(T.halo, 0.10 * T.glow)); halo.addColorStop(0.5, hex(T.pal[0], 0.05 * T.glow)); halo.addColorStop(1, hex(T.pal[0], 0));
      ctx.fillStyle = halo; ctx.fillRect(0, 0, W, H);
      /* Mode clair : une ombre légère sous le cerveau, posé sur la page */
      if (T.light) {
        ctx.save(); ctx.translate(cx, cy + S * 0.92); ctx.scale(1, 0.16);
        var sh = ctx.createRadialGradient(0, 0, 0, 0, 0, S * 0.95);
        sh.addColorStop(0, T.shadow); sh.addColorStop(1, 'transparent');
        ctx.fillStyle = sh; ctx.beginPath(); ctx.arc(0, 0, S * 0.95, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
      /* Mode sombre : effet additif (la lumière s'ajoute). Mode clair : peinture normale, couleurs profondes. */
      ctx.globalCompositeOperation = T.blend;
      function zoneCol(z) { return z < 0 ? T.stem : unie ? T.pal[0] : T.pal[z]; }
      function zoneAlpha(z) { return admin ? 1 : (z === ownZone ? 1.25 : 0.55); }
      S0.shell.forEach(function (d) {
        var depth = Math.max(0.25, Math.min(1, 1.05 - d.sz * 0.45));
        var a = (0.05 + 0.55 * d.rim * d.rim * d.rim) * depth * zoneAlpha(d.zone);
        ctx.fillStyle = hex(zoneCol(d.zone), Math.min(0.85, a * T.shellAlpha));
        var rr = (1 + d.rim * 0.9) * d.sp * T.shellSize;
        ctx.fillRect(d.sx - rr / 2, d.sy - rr / 2, rr, rr);
      });
      ctx.lineWidth = 0.8;
      S0.sulci.forEach(function (q) {
        ctx.strokeStyle = hex(zoneCol(q.zone), 0.16 * T.shellAlpha * zoneAlpha(q.zone));
        ctx.beginPath();
        q.pts.forEach(function (p, k) { if (k === 0) ctx.moveTo(p.sx, p.sy); else ctx.lineTo(p.sx, p.sy); });
        ctx.stroke();
      });
      var t = now * 0.001;
      S0.dedges.forEach(function (e) {
        var a = S0.decor[e.a], b = S0.decor[e.b];
        if (!decorZone(a.zone)) return;
        var syn = unie ? T.pal[1] : T.pal[a.zone ^ 1];
        ctx.strokeStyle = hex(syn, 0.16);
        ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.stroke();
        if (!reduced) {
          var u = (t * 0.3 * e.speed + e.phase) % 1, sz = 5 * a.sp;
          ctx.globalAlpha = 0.5;
          ctx.drawImage(sprites[syn], a.sx + (b.sx - a.sx) * u - sz / 2, a.sy + (b.sy - a.sy) * u - sz / 2, sz, sz);
          ctx.globalAlpha = 1;
        }
      });
      if (!reduced && now > nextDecor) {
        var cand = S0.decor.filter(function (n) { return decorZone(n.zone); });
        if (cand.length) cand[Math.floor(Math.random() * cand.length)].flash = 1;
        nextDecor = now + 180 + Math.random() * 360;
      }
      S0.decor.forEach(function (n) {
        if (!decorZone(n.zone)) return;
        var col = zoneCol(n.zone), rr = (1.8 + Math.sqrt(n.deg)) * n.sp, g = rr * (6 + n.flash * 7);
        ctx.globalAlpha = 0.42;
        ctx.drawImage(sprites[col], n.sx - g / 2, n.sy - g / 2, g, g);
        ctx.globalAlpha = 1;
        ctx.fillStyle = hex(T.core, 0.25 + n.flash * 0.4);
        ctx.beginPath(); ctx.arc(n.sx, n.sy, rr * 0.45, 0, Math.PI * 2); ctx.fill();
        n.flash *= Math.pow(0.93, dt / 16);
      });
      ctx.lineWidth = 1.1;
      edges.forEach(function (e) {
        var a = nodes[e.a], b = nodes[e.b];
        if (!passes(a) || !passes(b)) return;
        var syn = synOf(a), depth = Math.max(0.3, Math.min(1, 1.1 - (a.sz + b.sz) * 0.3));
        ctx.strokeStyle = hex(syn, 0.42 * depth);
        ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.stroke();
        if (!reduced) {
          var u = (t * 0.35 * e.speed + e.phase) % 1, px = a.sx + (b.sx - a.sx) * u, py = a.sy + (b.sy - a.sy) * u, sz = 8 * ((a.sp + b.sp) / 2);
          ctx.globalAlpha = 0.95 * depth;
          ctx.drawImage(sprites[syn] || sprites[T.core], px - sz / 2, py - sz / 2, sz, sz);
          ctx.globalAlpha = 1;
        }
      });
      if (!reduced && now > nextFire) {
        var vis = [];
        nodes.forEach(function (n, i) { if (n.deg > 0 && passes(n)) vis.push(i); });
        if (vis.length) fire(vis[Math.floor(Math.random() * vis.length)], 2);
        nextFire = now + 240 + Math.random() * 480;
      }
      var keep = [];
      pulses.forEach(function (p) {
        p.t += dt * 0.0019;
        var a = nodes[p.from], b = nodes[p.to];
        if (!passes(a) || !passes(b)) return;
        if (p.t >= 1) { fire(p.to, p.depth); return; }
        var px = a.sx + (b.sx - a.sx) * p.t, py = a.sy + (b.sy - a.sy) * p.t, sz = 18 * a.sp;
        ctx.drawImage(sprites[T.core], px - sz / 2, py - sz / 2, sz, sz);
        ctx.drawImage(sprites[synOf(a)] || sprites[T.core], px - sz, py - sz, sz * 2, sz * 2);
        keep.push(p);
      });
      pulses = keep;
      var order = nodes.map(function (n, i) { return i; }).filter(function (i) { return passes(nodes[i]); }).sort(function (i, j) { return nodes[j].sz - nodes[i].sz; });
      order.forEach(function (i) {
        var n = nodes[i], col = colorOf(n);
        var depth = Math.max(0.35, Math.min(1, 1.15 - n.sz * 0.5));
        var breathe = reduced ? 1 : 1 + 0.08 * Math.sin(t * 1.6 + i);
        var rr = (2.8 + Math.sqrt(n.deg) * 1.7) * n.sp * breathe, g = rr * (7 + n.flash * 9);
        if (T.light) { /* ombre légère sous chaque neurone */
          ctx.fillStyle = T.shadow; ctx.beginPath(); ctx.arc(n.sx + rr * 0.35, n.sy + rr * 0.6, rr * 1.35, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = depth;
        ctx.drawImage(sprites[col] || sprites[T.core], n.sx - g / 2, n.sy - g / 2, g, g);
        ctx.globalAlpha = 1;
        if (n.flash > 0.12) {
          ctx.strokeStyle = hex(col, n.flash * 0.8); ctx.lineWidth = 1;
          var L = rr * (3 + n.flash * 9);
          ctx.beginPath();
          for (var k = 0; k < 6; k++) {
            var ang = k * Math.PI / 3 + i;
            ctx.moveTo(n.sx + Math.cos(ang) * rr, n.sy + Math.sin(ang) * rr);
            ctx.lineTo(n.sx + Math.cos(ang) * L, n.sy + Math.sin(ang) * L);
          }
          ctx.stroke();
        }
        ctx.strokeStyle = hex(col, 0.8 * depth); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(n.sx, n.sy, rr * 1.25, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = hex(T.core, (0.6 + n.flash * 0.4) * depth);
        ctx.beginPath(); ctx.arc(n.sx, n.sy, rr * 0.5, 0, Math.PI * 2); ctx.fill();
        n.flash *= Math.pow(0.93, dt / 16);
      });
      if (ring) {
        ring.t += dt / 1400;
        var rn = nodes[ring.i];
        if (ring.t >= 1 || !rn) ring = null;
        else {
          ctx.strokeStyle = hex(colorOf(rn), (1 - ring.t) * 0.9); ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(rn.sx, rn.sy, 6 + ring.t * 90, 0, Math.PI * 2); ctx.stroke();
        }
      }
      ctx.globalCompositeOperation = 'source-over';
      var hi = hover >= 0 ? hover : sel;
      if (hi !== null && hi >= 0 && nodes[hi] && passes(nodes[hi])) {
        var n = nodes[hi], col = colorOf(n), rr = (2.8 + Math.sqrt(n.deg) * 1.7) * n.sp;
        ctx.strokeStyle = col; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(n.sx, n.sy, rr * 2.6 + 2 * Math.sin(t * 4), 0, Math.PI * 2); ctx.stroke();
        if (hover >= 0) {
          var team = PB.team(n.f.teamId);
          var l1 = n.f.titre, l2 = (team ? team.nom : '') + ' · ' + n.deg + (n.deg > 1 ? ' synapses' : ' synapse');
          ctx.font = '600 13px "Space Grotesk", sans-serif';
          var w = Math.max(ctx.measureText(l1).width, 130) + 24, bx = n.sx + 16, by = n.sy - 52;
          if (bx + w > W - 8) bx = n.sx - 16 - w;
          if (by < 8) by = n.sy + 16;
          ctx.fillStyle = hex(T.tip, 0.92); ctx.strokeStyle = hex(T.pal[n.zone], 0.75); ctx.lineWidth = 1;
          ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(bx, by, w, 44, 10); else ctx.rect(bx, by, w, 44); ctx.fill(); ctx.stroke();
          ctx.fillStyle = T.text; ctx.fillText(l1, bx + 12, by + 19);
          ctx.font = '500 12px Inter, sans-serif'; ctx.fillStyle = T.text2; ctx.fillText(l2, bx + 12, by + 36);
        }
      }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return self;
  };
})();
