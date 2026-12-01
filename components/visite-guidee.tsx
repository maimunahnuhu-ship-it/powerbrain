"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/**
 * Visite guidée du Dashboard (Lot 7, docs/ecrans.md E4 et design-system.md § 8.8).
 * - Se lance seule à la première arrivée sur le Dashboard. « Visite déjà vue » est gardé dans le navigateur
 *   (localStorage), jamais dans la base.
 * - Le bouton « ? » de l'en-tête la relance (événement « pb-visite », ou demande gardée le temps d'arriver sur le Dashboard).
 * - Chaque étape met en valeur une zone repérée par l'attribut data-visite ; le reste de l'écran est assombri.
 * - Si la zone est cachée (sur mobile, les boutons de l'en-tête sont dans le menu ☰), on montre le bouton du menu.
 */

export const CLE_VISITE_VUE = "pb-visite-vue";
export const CLE_VISITE_RELANCER = "pb-visite-relancer";
export const EVENEMENT_VISITE = "pb-visite";

type Etape = {
  titre: string;
  texte: string;
  /** Texte quand la zone visée est remplacée par le menu ☰ ou qu'on est sur un écran tactile. */
  texteMobile?: string;
  /** Zone visée (sélecteur CSS) ; sans cible, la bulle est au centre de l'écran. */
  cible?: string;
  /** Zone de secours quand la cible est cachée. */
  secours?: string;
};

function etapes(admin: boolean): Etape[] {
  const liste: Etape[] = [
    {
      titre: "Bienvenue dans PowerBrain",
      texte: admin
        ? "Voici le cerveau de ton organisation : le savoir de toutes tes équipes, en petites fiches reliées entre elles."
        : "Voici ton cerveau d'équipe : le savoir de ton équipe, en petites fiches reliées entre elles.",
    },
    {
      titre: "Le cerveau",
      texte: admin
        ? "Chaque neurone est une fiche, et chaque lobe de couleur est une équipe. Glisse pour tourner autour du cerveau."
        : "Chaque neurone est une fiche. Glisse pour tourner autour du cerveau.",
      texteMobile: admin
        ? "Chaque neurone est une fiche, et chaque lobe de couleur est une équipe. Glisse le doigt pour tourner autour du cerveau."
        : "Chaque neurone est une fiche. Glisse le doigt pour tourner autour du cerveau.",
      cible: '[data-visite="cerveau"]',
    },
    {
      titre: "Les synapses",
      texte: "Ce sont les liens entre tes fiches. Clique un neurone pour ouvrir sa fiche.",
      texteMobile: "Ce sont les liens entre tes fiches. Touche un neurone pour ouvrir sa fiche.",
      cible: '[data-visite="cerveau"]',
    },
    {
      titre: "Le panneau de chiffres",
      texte: "La santé de ton cerveau : tes fiches, tes liens, tes mots, et la part des fiches reliées.",
      cible: '[data-visite="chiffres"]',
    },
    {
      titre: "Le panneau d'activité",
      texte: "Ta série de jours avec une nouvelle fiche, et tes derniers neurones.",
      cible: '[data-visite="activite"]',
    },
  ];
  if (admin)
    liste.push({
      titre: "Équipes et Membres",
      texte: "Tu es admin : crée les équipes (chacune a son lobe) et ajoute les membres de ton organisation.",
      texteMobile: "Tu es admin : dans le menu ☰, « Équipes » et « Membres » te servent à créer les équipes et à ajouter les membres.",
      cible: '[data-visite="admin"]',
      secours: ".pb-header .burger",
    });
  liste.push({
    titre: "+ Nouvelle fiche et Dicter",
    texte: "Ajoute ton savoir : en écrivant, en collant un texte ou à l'oral.",
    texteMobile: "Dans le menu ☰ : « + Nouvelle fiche » et « Dicter une fiche » ajoutent ton savoir, en écrivant, en collant ou à l'oral.",
    cible: '[data-visite="ajouter"]',
    secours: ".pb-header .burger",
  });
  return liste;
}

type Boite = { top: number; left: number; width: number; height: number };

/** Rectangle qui englobe tous les éléments visibles du sélecteur (ex. les deux liens Équipes et Membres). */
function rectangle(selecteur: string): Boite | null {
  let haut = Infinity, gauche = Infinity, bas = -Infinity, droite = -Infinity;
  document.querySelectorAll<HTMLElement>(selecteur).forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return;
    haut = Math.min(haut, r.top);
    gauche = Math.min(gauche, r.left);
    bas = Math.max(bas, r.bottom);
    droite = Math.max(droite, r.right);
  });
  return haut === Infinity ? null : { top: haut, left: gauche, width: droite - gauche, height: bas - haut };
}

const MARGE = 8; // espace entre la zone et le halo
const ECART = 14; // espace entre la zone et la bulle
const BORD = 12; // espace minimal avec le bord de l'écran

function memeBoite(a: Boite | null, b: Boite | null) {
  if (!a || !b) return a === b;
  return Math.abs(a.top - b.top) < 0.5 && Math.abs(a.left - b.left) < 0.5 && Math.abs(a.width - b.width) < 0.5 && Math.abs(a.height - b.height) < 0.5;
}

export function VisiteGuidee({ admin }: { admin: boolean }) {
  const liste = etapes(admin);
  const total = liste.length;
  const [ouverte, setOuverte] = useState(false);
  const [n, setN] = useState(0);
  const [zone, setZone] = useState<Boite | null>(null);
  const [secoursUtilise, setSecoursUtilise] = useState(false);
  const [bulle, setBulle] = useState<{ top: number; left: number; width: number } | null>(null);
  const refBulle = useRef<HTMLDivElement>(null);
  const refSuivant = useRef<HTMLButtonElement>(null);
  const focusAvant = useRef<HTMLElement | null>(null);

  const ouvrir = useCallback(() => {
    focusAvant.current = document.activeElement as HTMLElement | null;
    setN(0);
    setOuverte(true);
    try {
      localStorage.setItem(CLE_VISITE_VUE, "1");
    } catch {
      /* stockage indisponible : la visite se relancera à la prochaine arrivée */
    }
  }, []);

  const fermer = useCallback(() => {
    setOuverte(false);
    setZone(null);
    setBulle(null);
    focusAvant.current?.focus?.();
  }, []);

  // Lancement : première arrivée, ou demande faite par le bouton « ? » depuis une autre page.
  useEffect(() => {
    let lancer = false;
    try {
      lancer = !localStorage.getItem(CLE_VISITE_VUE) || sessionStorage.getItem(CLE_VISITE_RELANCER) === "1";
      sessionStorage.removeItem(CLE_VISITE_RELANCER);
    } catch {
      /* stockage indisponible */
    }
    // On laisse le Dashboard s'afficher avant de lancer la visite.
    const t = lancer ? window.setTimeout(ouvrir, 400) : undefined;
    window.addEventListener(EVENEMENT_VISITE, ouvrir);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener(EVENEMENT_VISITE, ouvrir);
    };
  }, [ouvrir]);

  const etape = liste[n];

  // À chaque étape : faire défiler la page pour que la zone soit visible (sous l'en-tête collant).
  useEffect(() => {
    if (!ouverte || !etape.cible) return;
    const el =
      [...document.querySelectorAll<HTMLElement>(etape.cible)].find((e) => e.getBoundingClientRect().width > 0) ??
      (etape.secours ? document.querySelector<HTMLElement>(etape.secours) : null);
    if (!el) return;
    const r = el.getBoundingClientRect();
    const entete = document.querySelector(".pb-header")?.getBoundingClientRect().bottom ?? 0;
    const dansEntete = el.closest(".pb-header");
    if (dansEntete) return; // l'en-tête est toujours visible
    const visible = r.top >= entete + MARGE && r.bottom <= window.innerHeight - MARGE;
    if (!visible) {
      const doux = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: window.scrollY + r.top - entete - 16, behavior: doux ? "smooth" : "auto" });
    }
  }, [ouverte, n, etape.cible, etape.secours]);

  // Suivi de la zone et placement de la bulle, à chaque image tant que la visite est ouverte
  // (défilement, redimensionnement, chargement du cerveau…).
  useLayoutEffect(() => {
    if (!ouverte) return;
    let image = 0;
    let derniereZone: Boite | null | undefined;
    let derniereBulle = "";
    const suivre = () => {
      let z: Boite | null = null;
      let secours = false;
      if (etape.cible) {
        z = rectangle(etape.cible);
        if (!z && etape.secours) {
          z = rectangle(etape.secours);
          secours = !!z;
        }
      }
      // Partie visible seulement (une zone plus haute que l'écran est coupée au bord).
      if (z) {
        const haut = Math.max(z.top, 0);
        const bas = Math.min(z.top + z.height, window.innerHeight);
        z = { top: haut, left: z.left, width: z.width, height: Math.max(bas - haut, 0) };
        z = { top: z.top - MARGE, left: z.left - MARGE, width: z.width + 2 * MARGE, height: z.height + 2 * MARGE };
      }
      if (derniereZone === undefined || !memeBoite(derniereZone, z)) {
        derniereZone = z;
        setZone(z);
        setSecoursUtilise(secours);
      }
      const b = refBulle.current;
      if (b) {
        const p = placer(z, b.offsetHeight);
        const cle = `${Math.round(p.top)}|${Math.round(p.left)}|${Math.round(p.width)}`;
        if (cle !== derniereBulle) {
          derniereBulle = cle;
          setBulle(p);
        }
      }
      image = requestAnimationFrame(suivre);
    };
    suivre();
    return () => cancelAnimationFrame(image);
  }, [ouverte, n, etape.cible, etape.secours]);

  // Clavier : flèches pour avancer ou reculer, Échap pour passer.
  useEffect(() => {
    if (!ouverte) return;
    const touche = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        fermer();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        if (n < total - 1) setN(n + 1);
        else fermer();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        if (n > 0) setN(n - 1);
      }
    };
    document.addEventListener("keydown", touche);
    return () => document.removeEventListener("keydown", touche);
  }, [ouverte, n, total, fermer]);

  // Le focus va sur « Suivant » à chaque étape (lecteurs d'écran et clavier).
  useEffect(() => {
    if (ouverte) refSuivant.current?.focus({ preventScroll: true });
  }, [ouverte, n]);

  if (!ouverte) return null;

  // Texte « mobile » : quand on montre le menu ☰ à la place de la zone, ou sur un écran tactile (glisser le doigt, toucher).
  // (La visite ne s'affiche qu'après le chargement, dans le navigateur : window existe.)
  const tactile = window.matchMedia("(hover: none)").matches;
  const versionMobile = etape.secours ? secoursUtilise : tactile;
  const texte = versionMobile && etape.texteMobile ? etape.texteMobile : etape.texte;
  const derniere = n === total - 1;
  // Sans zone : un « trou » de taille nulle au centre, le voile couvre tout l'écran.
  const trou = zone ?? { top: window.innerHeight / 2, left: window.innerWidth / 2, width: 0, height: 0 };

  // Rendue directement dans <body> : au-dessus de l'en-tête collant et du cerveau.
  return createPortal(
    <div className="visite" aria-live="polite">
      <div
        className={`visite-trou${zone ? " cible" : ""}`}
        style={{ top: trou.top, left: trou.left, width: trou.width, height: trou.height }}
        aria-hidden="true"
      />
      <div
        ref={refBulle}
        key={n}
        className="visite-bulle"
        role="dialog"
        aria-modal="false"
        aria-labelledby="visite-titre"
        aria-describedby="visite-texte"
        style={bulle ? { top: bulle.top, left: bulle.left, width: bulle.width } : { visibility: "hidden" }}
      >
        <div className="row-between" style={{ flexWrap: "nowrap" }}>
          <span className="eyebrow">Visite guidée</span>
          <span className="mono visite-compteur" aria-label={`Étape ${n + 1} sur ${total}`}>
            {n + 1}/{total}
          </span>
        </div>
        <h2 id="visite-titre">{etape.titre}</h2>
        <p id="visite-texte">{texte}</p>
        <div className="visite-actions">
          <button type="button" className="btn btn-ghost btn-sm" onClick={fermer}>
            Passer
          </button>
          <span className="visite-nav">
            {n > 0 && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setN(n - 1)}>
                Précédent
              </button>
            )}
            <button ref={refSuivant} type="button" className="btn btn-primary btn-sm" onClick={() => (derniere ? fermer() : setN(n + 1))}>
              {derniere ? "Terminer" : "Suivant"}
            </button>
          </span>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/**
 * Place la bulle autour de la zone : dessous, sinon au-dessus, sinon à droite ou à gauche ;
 * si rien ne tient (zone très grande), en bas de la partie visible de la zone.
 * Sur mobile (< 768 px), la bulle prend toute la largeur et se place sous la zone.
 */
function placer(z: Boite | null, hauteur: number) {
  const L = window.innerWidth;
  const H = window.innerHeight;
  const mobile = L < 768;
  const largeur = mobile ? L - 2 * BORD : Math.min(380, L - 2 * BORD);
  const borner = (v: number, min: number, max: number) => Math.max(min, Math.min(v, max));
  const basMax = H - hauteur - BORD;

  if (!z) return { top: borner((H - hauteur) / 2, BORD, basMax), left: (L - largeur) / 2, width: largeur };

  const centreX = borner(z.left + z.width / 2 - largeur / 2, BORD, L - largeur - BORD);
  const dessous = z.top + z.height + ECART;
  if (mobile) return { top: borner(dessous, BORD, basMax), left: BORD, width: largeur };

  if (dessous + hauteur <= H - BORD) return { top: dessous, left: centreX, width: largeur };
  const dessus = z.top - ECART - hauteur;
  if (dessus >= BORD) return { top: dessus, left: centreX, width: largeur };
  const centreY = borner(z.top + z.height / 2 - hauteur / 2, BORD, basMax);
  if (z.left + z.width + ECART + largeur <= L - BORD) return { top: centreY, left: z.left + z.width + ECART, width: largeur };
  if (z.left - ECART - largeur >= BORD) return { top: centreY, left: z.left - ECART - largeur, width: largeur };
  // Zone plus grande que l'écran (le cerveau) : la bulle se pose en bas, au centre de la zone.
  return { top: borner(z.top + z.height - hauteur - 2 * ECART, BORD, basMax), left: centreX, width: largeur };
}
