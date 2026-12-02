/* PowerBrain — extension « Envoyer à PowerBrain » (service worker, Manifest V3).
 *
 * Principe (voir README.md et docs/securite.md) :
 *  - l'extension ne parle JAMAIS à la base et ne contient AUCUNE clé ;
 *  - elle lit la page (titre, adresse, texte sélectionné ou contenu principal ; vidéo YouTube : description et transcription),
 *    puis ouvre PowerBrain sur « Nouvelle fiche » ;
 *  - le contenu est déposé dans le formulaire par un message du navigateur (window.postMessage), jamais dans l'adresse ;
 *  - la personne, connectée à PowerBrain dans son navigateur, vérifie et clique sur « Enregistrer la fiche ».
 */

const ADRESSE_PAR_DEFAUT = "https://powerbrain-gamma.vercel.app";

/* ---------- Menu du clic droit sur un texte sélectionné ---------- */
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({ id: "envoyer-selection", title: "Envoyer à PowerBrain", contexts: ["selection"] });
});

chrome.action.onClicked.addListener((onglet) => envoyer(onglet, null));
chrome.contextMenus.onClicked.addListener((info, onglet) => {
  if (info.menuItemId === "envoyer-selection" && onglet) envoyer(onglet, info.selectionText || "");
});

/** Adresse de PowerBrain réglée dans les options (prod par défaut), sans « / » final. */
async function adressePowerBrain() {
  const { adresse } = await chrome.storage.sync.get("adresse");
  return (adresse || ADRESSE_PAR_DEFAUT).replace(/\/+$/, "");
}

/** Lit la page de l'onglet, puis ouvre PowerBrain sur « Nouvelle fiche » et y dépose le contenu. */
async function envoyer(onglet, selectionMenu) {
  let fiche = null;
  try {
    const [resultat] = await chrome.scripting.executeScript({
      target: { tabId: onglet.id },
      func: extrairePage,
      args: [selectionMenu],
    });
    fiche = resultat && resultat.result;
  } catch (e) {
    // Pages que Chrome interdit de lire (chrome://, Chrome Web Store, PDF…) : on garde le titre et l'adresse.
    console.warn("[PowerBrain] page illisible :", e && e.message);
  }
  if (fiche && fiche.youtube) fiche = await terminerYoutube(onglet, fiche);
  if (!fiche) {
    fiche = {
      titre: onglet.title || "",
      contenu: selectionMenu || "",
      urlSource: /^https?:/.test(onglet.url || "") ? onglet.url : "",
      avertissement: "Cette page ne peut pas être lue par l'extension : seuls le titre et l'adresse ont été repris.",
    };
  }

  const base = await adressePowerBrain();
  const nouvel = await chrome.tabs.create({ url: `${base}/fiches/nouvelle?depuis=extension`, index: onglet.index + 1 });
  // Le contenu attend dans la mémoire de session de l'extension (effacée à la fermeture du navigateur), lié à cet onglet.
  await chrome.storage.session.set({ [`envoi-${nouvel.id}`]: { base, fiche } });
  const actuel = await chrome.tabs.get(nouvel.id).catch(() => null);
  if (actuel && actuel.status === "complete") livrer(nouvel.id, actuel.url);
}

/* ---------- YouTube : transcription, avec un journal de chaque tentative ---------- */

/** Écrit chaque tentative dans la console du service worker (chrome://extensions → « service worker »). */
function journal(lignes) {
  for (const l of lignes || []) console.log(`[PowerBrain] YouTube — ${l}`);
}

/**
 * La lecture de la page (méthode 1 : panneau « Transcription ») a été faite par extrairePage.
 * Si elle n'a rien donné, méthode 2 : les sous-titres du lecteur, lus dans le MONDE DE LA PAGE (les variables de YouTube
 * ne sont pas visibles depuis le monde isolé de l'extension). Puis on compose la fiche.
 */
async function terminerYoutube(onglet, yt) {
  console.log(`[PowerBrain] YouTube — vidéo ${yt.idVideo} : « ${yt.titre} »`);
  journal(yt.journal);
  let transcription = yt.transcription;
  if (!transcription) {
    try {
      const [resultat] = await chrome.scripting.executeScript({
        target: { tabId: onglet.id },
        world: "MAIN",
        func: sousTitresDuLecteur,
        args: [yt.idVideo],
      });
      const r = (resultat && resultat.result) || {};
      journal(r.journal);
      transcription = r.texte || "";
    } catch (e) {
      journal([`méthode 2 (sous-titres du lecteur) : erreur — ${e && e.message}`]);
    }
  }
  journal([transcription ? `résultat : transcription trouvée (${transcription.length} caractères)` : "résultat : aucune transcription — message affiché dans PowerBrain"]);

  const parties = [];
  if (yt.selection) parties.push(yt.selection);
  if (yt.description) parties.push(`Description :\n${yt.description}`);
  if (transcription) parties.push(`Transcription :\n${transcription}`);
  return {
    titre: yt.titre,
    contenu: parties.join("\n\n"),
    urlSource: yt.urlSource,
    avertissement: transcription
      ? null
      : "Pas de transcription disponible sur cette vidéo : la fiche contient le titre, l'adresse et la description, sans transcription.",
  };
}

/**
 * Méthode 2, exécutée dans le MONDE DE LA PAGE YouTube : les pistes de sous-titres du lecteur (getPlayerResponse,
 * qui suit la vidéo affichée même sans rechargement), sinon ytInitialPlayerResponse du HTML (seulement si c'est la même vidéo).
 * Remarque : YouTube renvoie souvent une réponse vide sans son jeton interne ; c'est une solution de secours.
 */
async function sousTitresDuLecteur(idVideo) {
  const lignes = [];
  try {
    const lecteur = document.querySelector("#movie_player");
    let reponse = lecteur && typeof lecteur.getPlayerResponse === "function" ? lecteur.getPlayerResponse() : null;
    let origine = "lecteur (getPlayerResponse)";
    if (!reponse || (reponse.videoDetails && reponse.videoDetails.videoId !== idVideo)) {
      const html = window.ytInitialPlayerResponse;
      if (html && html.videoDetails && html.videoDetails.videoId === idVideo) {
        reponse = html;
        origine = "HTML (ytInitialPlayerResponse)";
      } else {
        lignes.push("méthode 2 (sous-titres du lecteur) : données du lecteur introuvables pour cette vidéo");
        return { texte: "", journal: lignes };
      }
    }
    const pistes = (((reponse.captions || {}).playerCaptionsTracklistRenderer || {}).captionTracks || []);
    if (!pistes.length) {
      lignes.push(`méthode 2 (${origine}) : aucune piste de sous-titres`);
      return { texte: "", journal: lignes };
    }
    const langue = (document.documentElement.lang || "fr").slice(0, 2);
    const piste =
      pistes.find((p) => p.languageCode === langue && p.kind !== "asr") ||
      pistes.find((p) => p.kind !== "asr") ||
      pistes[0];
    const r = await fetch(`${piste.baseUrl}&fmt=json3`, { credentials: "include" });
    const brut = await r.text();
    if (!brut) {
      lignes.push(`méthode 2 (${origine}) : piste « ${piste.languageCode} » — réponse vide (YouTube exige un jeton)`);
      return { texte: "", journal: lignes };
    }
    const donnees = JSON.parse(brut);
    const texte = (donnees.events || [])
      .map((e) => (e.segs || []).map((x) => x.utf8 || "").join(""))
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
    lignes.push(`méthode 2 (${origine}) : piste « ${piste.languageCode} » — ${texte ? texte.length + " caractères" : "vide"}`);
    return { texte, journal: lignes };
  } catch (e) {
    lignes.push(`méthode 2 (sous-titres du lecteur) : erreur — ${e && e.message}`);
    return { texte: "", journal: lignes };
  }
}

/* ---------- Dépôt dans le formulaire de PowerBrain ---------- */
// Après la connexion (si besoin), PowerBrain revient sur /fiches/nouvelle?depuis=extension : on dépose alors la fiche.
chrome.tabs.onUpdated.addListener((idOnglet, changement, onglet) => {
  if (changement.status === "complete" || changement.url) livrer(idOnglet, onglet.url);
});
chrome.tabs.onRemoved.addListener((idOnglet) => chrome.storage.session.remove(`envoi-${idOnglet}`));

async function livrer(idOnglet, adresse) {
  const cle = `envoi-${idOnglet}`;
  const { [cle]: envoi } = await chrome.storage.session.get(cle);
  if (!envoi || !adresse) return;
  let u;
  try {
    u = new URL(adresse);
  } catch {
    return;
  }
  // Seulement sur le formulaire « Nouvelle fiche » de l'adresse PowerBrain réglée (jamais sur un autre site).
  if (u.origin !== new URL(envoi.base).origin || u.pathname !== "/fiches/nouvelle" || u.searchParams.get("depuis") !== "extension") return;
  try {
    const [resultat] = await chrome.scripting.executeScript({ target: { tabId: idOnglet }, func: deposer, args: [envoi.fiche] });
    if (resultat && resultat.result) await chrome.storage.session.remove(cle); // reçu par la page : on n'en garde rien
  } catch (e) {
    console.warn("[PowerBrain] dépôt impossible :", e && e.message);
  }
}

/**
 * Exécutée DANS la page PowerBrain : envoie la fiche au formulaire par window.postMessage (même fenêtre, même origine),
 * et renvoie true quand la page confirme l'avoir reçue. La page ne prend que la première fiche et n'enregistre rien.
 */
function deposer(fiche) {
  return new Promise((resolve) => {
    const envoyerFiche = () => window.postMessage({ type: "powerbrain:fiche", fiche }, location.origin);
    const fin = setTimeout(() => {
      window.removeEventListener("message", ecouter);
      resolve(false);
    }, 20000);
    function ecouter(e) {
      if (e.source !== window || e.origin !== location.origin || !e.data) return;
      if (e.data.type === "powerbrain:pret") envoyerFiche(); // le formulaire vient de s'afficher
      if (e.data.type === "powerbrain:recu") {
        clearTimeout(fin);
        window.removeEventListener("message", ecouter);
        resolve(true);
      }
    }
    window.addEventListener("message", ecouter);
    envoyerFiche();
  });
}

/* ---------- Lecture de la page (exécutée DANS la page lue, dans le navigateur de la personne) ---------- */
async function extrairePage(selectionMenu) {
  const propre = (t) =>
    String(t || "")
      .replace(/ /g, " ")
      .replace(/[ \t]+/g, " ")
      .replace(/ *\n */g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
  const meta = (nom) => {
    const m = document.querySelector(`meta[property="${nom}"], meta[name="${nom}"]`);
    return m ? m.getAttribute("content") || "" : "";
  };
  const urlSource = location.href;
  const selection = propre(selectionMenu || String(window.getSelection() || ""));
  const hote = location.hostname;

  /* Texte lisible d'un bloc, sans menus, en-têtes, pieds de page, publicités, formulaires ni boutons. */
  function texteNettoye(racine) {
    const copie = racine.cloneNode(true);
    const inutiles =
      "nav, header, footer, aside, script, style, noscript, iframe, svg, canvas, video, audio, form, button, select, input, textarea, " +
      "[role=navigation], [role=banner], [role=contentinfo], [role=complementary], [role=search], [role=dialog], [aria-hidden=true], [hidden]";
    copie.querySelectorAll(inutiles).forEach((n) => n.remove());
    const pub = /(^|[-_\s])(ads?|advert\w*|banner|cookie\w*|consent|promo\w*|sponsor\w*|newsletter|share|social|related|comments?|popup|modal|sidebar|breadcrumbs?)([-_\s]|$)/i;
    copie.querySelectorAll("[class], [id]").forEach((n) => {
      if (pub.test(`${n.getAttribute("class") || ""} ${n.id || ""}`)) n.remove();
    });
    // innerText a besoin que le bloc soit affiché pour garder les retours à la ligne : on le pose hors de l'écran, invisible.
    const boite = document.createElement("div");
    boite.style.cssText = "position:fixed;left:-100000px;top:0;width:900px;opacity:0;pointer-events:none;";
    boite.appendChild(copie);
    document.body.appendChild(boite);
    const t = copie.innerText;
    boite.remove();
    return propre(t);
  }

  /* ---- YouTube : titre, adresse, description ; transcription par le panneau « Transcription » (méthode 1) ---- */
  if (/(^|\.)youtube\.com$/.test(hote) && location.pathname === "/watch") {
    const lignes = [];
    // La vidéo affichée MAINTENANT (YouTube change de vidéo sans recharger la page) : l'identifiant de l'adresse.
    const idVideo = new URLSearchParams(location.search).get("v") || "";
    const titre =
      propre((document.querySelector("h1.ytd-watch-metadata") || {}).innerText) || document.title.replace(/ - YouTube$/, "");

    // Description : on déplie « …plus » pour l'avoir en entière.
    const plus = document.querySelector("#description-inline-expander #expand, ytd-text-inline-expander #expand");
    if (plus && plus.offsetParent !== null) {
      plus.click();
      await attendre(400);
    }
    const blocDescription = document.querySelector("#description-inline-expander, ytd-text-inline-expander");
    const description = propre(blocDescription ? blocDescription.innerText : "") || propre(meta("og:description") || meta("description"));

    // Segments de la transcription : nouvelle présentation (transcript-segment-view-model) et ancienne (ytd-transcript-segment-renderer).
    const SEGMENTS = "transcript-segment-view-model, ytd-transcript-segment-renderer";
    const horodatage = /^\d{1,2}(:\d{2}){1,2}$/;
    const texteSegment = (seg) => {
      const t = seg.querySelector("span[role=text], .segment-text, yt-formatted-string.segment-text");
      if (t) return t.textContent;
      // Secours : tout le texte du segment, sans l'horodatage ni son libellé (« 1 seconde »).
      return [...seg.childNodes]
        .map((n) => n.textContent || "")
        .filter((x) => x.trim() && !horodatage.test(x.trim()) && !/^\d+\s*(secondes?|minutes?|heures?|seconds?|minutes?|hours?)\b/i.test(x.trim()))
        .join(" ");
    };
    const lireSegments = () => [...document.querySelectorAll(SEGMENTS)];
    const signature = () => {
      const s = lireSegments();
      return s.length ? `${s.length}|${texteSegment(s[0])}|${texteSegment(s[s.length - 1])}` : "";
    };
    const panneauDe = (el) => el && el.closest("ytd-engagement-panel-section-list-renderer");
    // Le bouton « Afficher la transcription » : de préférence celui de la description sous la vidéo.
    const boutonOuvrir = () => {
      const tous = [...document.querySelectorAll("button")].filter((b) =>
        /(afficher la transcription|show transcript|transcription anzeigen|mostrar transcripci)/i.test(
          `${b.getAttribute("aria-label") || ""} ${b.innerText || ""}`,
        ),
      );
      return tous.find((b) => !panneauDe(b) && b.offsetParent !== null) || tous.find((b) => !panneauDe(b)) || tous[0];
    };

    let transcription = "";
    let ouvertParNous = false;
    try {
      // Des segments déjà affichés peuvent venir de la vidéo précédente (navigation sans rechargement) : on les note.
      const avant = signature();
      if (avant) lignes.push(`méthode 1 (panneau Transcription) : un panneau déjà ouvert contient ${lireSegments().length} segments, on le recharge pour la vidéo affichée`);
      let bouton = boutonOuvrir();
      if (!bouton) {
        // Le bouton est dans la description dépliée : on attend qu'il apparaisse.
        for (let i = 0; i < 15 && !bouton; i++) {
          await attendre(200);
          bouton = boutonOuvrir();
        }
      }
      if (!bouton) {
        lignes.push("méthode 1 (panneau Transcription) : bouton « Afficher la transcription » introuvable sur la page");
      } else {
        lignes.push(`méthode 1 (panneau Transcription) : clic sur « ${(bouton.getAttribute("aria-label") || bouton.innerText || "").trim()} »`);
        bouton.click();
        ouvertParNous = true;
        // On attend des segments de CETTE vidéo : nouveaux (signature différente), ou les mêmes après 2,5 s (même vidéo).
        const debut = Date.now();
        while (Date.now() - debut < 12000) {
          await attendre(250);
          const sig = signature();
          if (sig && (sig !== avant || Date.now() - debut > 2500)) break;
        }
        await attendre(400); // le temps que la liste finisse de s'afficher
        const segments = lireSegments();
        transcription = propre(segments.map(texteSegment).join(" "));
        lignes.push(
          segments.length
            ? `méthode 1 (panneau Transcription) : ${segments.length} segments lus, ${transcription.length} caractères`
            : "méthode 1 (panneau Transcription) : le panneau s'est ouvert mais aucun segment n'est apparu en 12 s",
        );
      }
    } catch (e) {
      lignes.push(`méthode 1 (panneau Transcription) : erreur — ${e && e.message}`);
    }
    // On referme le panneau qu'on a ouvert.
    if (ouvertParNous) {
      const panneau = panneauDe(document.querySelector(SEGMENTS));
      const fermer = panneau && [...panneau.querySelectorAll("button")].find((b) => /^(fermer|close)/i.test(b.getAttribute("aria-label") || ""));
      if (fermer) fermer.click();
      else if (panneau) panneau.setAttribute("visibility", "ENGAGEMENT_PANEL_VISIBILITY_HIDDEN");
      lignes.push(`méthode 1 (panneau Transcription) : panneau ${fermer || panneau ? "refermé" : "introuvable à refermer"}`);
    }

    return { youtube: true, idVideo, titre, urlSource, selection, description, transcription, journal: lignes };
  }

  /* ---- Notion (et tout autre site) : titre de la page + texte du contenu ---- */
  const notion = /(^|\.)notion\.(so|site|com)$/.test(hote);
  const titre = propre(
    notion ? document.title.replace(/\s*\|\s*Notion$/, "") : meta("og:title") || document.title || (document.querySelector("h1") || {}).innerText,
  );
  if (selection) return { titre, contenu: selection, urlSource, avertissement: null };

  let racine = notion ? document.querySelector(".notion-page-content") : null;
  if (!racine) {
    // Le bloc principal : article, main ou [role=main] (celui qui a le plus de texte), sinon toute la page.
    const candidats = [...document.querySelectorAll("article, main, [role=main]")];
    racine = candidats.sort((a, b) => (b.innerText || "").length - (a.innerText || "").length)[0] || document.body;
  }
  return { titre, contenu: texteNettoye(racine).slice(0, 100000), urlSource, avertissement: null };
}
