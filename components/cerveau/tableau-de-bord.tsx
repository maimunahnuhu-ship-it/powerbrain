"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { DonneesCerveau } from "@/lib/cerveau";
import { SOURCES, SOURCE_INFO, couleurEquipe, couleurTag, halo, normaliser } from "@/lib/fiches-regles";
import { BadgeSource, PastilleTag } from "@/components/fiches/pastilles";
import { VisiteGuidee } from "@/components/visite-guidee";
import { ToileCerveau, type CommandesCerveau, type EtatCerveau } from "./toile-cerveau";

/* ---- Mode de couleur du cerveau, gardé dans le navigateur ---- */
const CLE_MODE = "pb-brain-mode";
const abonnesMode = new Set<() => void>();
function lireMode(): EtatCerveau["mode"] {
  try {
    const m = localStorage.getItem(CLE_MODE);
    return m === "tag" || m === "unie" ? m : "equipe";
  } catch {
    return "equipe";
  }
}
function ecrireMode(m: EtatCerveau["mode"]) {
  try {
    localStorage.setItem(CLE_MODE, m);
  } catch {
    /* stockage indisponible */
  }
  abonnesMode.forEach((f) => f());
}
function sAbonnerMode(f: () => void) {
  abonnesMode.add(f);
  return () => abonnesMode.delete(f);
}
export function useModeCerveau() {
  return useSyncExternalStore(sAbonnerMode, lireMode, () => "equipe" as const);
}

const MODES: { id: EtatCerveau["mode"]; libelle: string }[] = [
  { id: "equipe", libelle: "Par équipe" },
  { id: "tag", libelle: "Par tag" },
  { id: "unie", libelle: "Unie" },
];
const pluriel = (n: number, un: string, plusieurs: string) => `${n.toLocaleString("fr-FR")} ${n > 1 ? plusieurs : un}`;

/** Commandes au-dessus du cerveau : mode de couleur, filtres Tag et Équipe (admin). */
export function CommandesFiltres({
  donnees,
  mode,
  tag,
  equipe,
  setTag,
  setEquipe,
  partie = "tout",
}: {
  partie?: "tout" | "couleurs" | "filtres";
  donnees: DonneesCerveau;
  mode: EtatCerveau["mode"];
  tag: string;
  equipe: string;
  setTag: (v: string) => void;
  setEquipe: (v: string) => void;
}) {
  const tags = useMemo(
    () => [...new Set(donnees.fiches.flatMap((f) => f.tags))].sort((a, b) => a.localeCompare(b, "fr")),
    [donnees.fiches],
  );
  return (
    <>
      {partie !== "filtres" && (
      <div className="segmented" role="group" aria-label="Couleurs du cerveau">
        {MODES.map((m) => (
          <button key={m.id} type="button" aria-pressed={mode === m.id} onClick={() => ecrireMode(m.id)}>
            {m.libelle}
          </button>
        ))}
      </div>
      )}
      {partie !== "couleurs" && (
      <>
      <label className="sr-only" htmlFor="f-tag">
        Filtrer par tag
      </label>
      <select className="select-pill" id="f-tag" value={tag} onChange={(e) => setTag(e.target.value)}>
        <option value="">Tous les tags</option>
        {tags.map((t) => (
          <option key={t} value={t}>
            #{t}
          </option>
        ))}
      </select>
      {donnees.admin && (
        <>
          <label className="sr-only" htmlFor="f-team">
            Filtrer par équipe
          </label>
          <select className="select-pill" id="f-team" value={equipe} onChange={(e) => setEquipe(e.target.value)}>
            <option value="">Toutes les équipes</option>
            {donnees.equipes.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nom}
              </option>
            ))}
          </select>
        </>
      )}
      </>
      )}
    </>
  );
}

/** Carte d'un neurone (au clic ou au toucher) : équipe, tags, source, synapses, « Ouvrir la fiche ». */
export function CarteNeurone({ donnees, id, onFermer }: { donnees: DonneesCerveau; id: number; onFermer: () => void }) {
  const f = donnees.fiches.find((x) => x.id === id);
  if (!f) return null;
  const voisins = donnees.liens
    .filter(([a, b]) => a === id || b === id)
    .map(([a, b]) => donnees.fiches.find((x) => x.id === (a === id ? b : a)))
    .filter((x): x is NonNullable<typeof x> => !!x);
  const c = couleurEquipe(f.idEquipe);
  const syn = couleurEquipe(f.idEquipe ^ 1);
  const equipe = donnees.equipes.find((e) => e.id === f.idEquipe)?.nom ?? "";
  return (
    <div className="selcard" style={{ border: `1px solid ${c}`, boxShadow: halo(c, 40) }} role="dialog" aria-label={`Fiche ${f.titre}`}>
      <div className="row-between" style={{ alignItems: "flex-start", flexWrap: "nowrap" }}>
        <div className="stack-sm" style={{ gap: 4, minWidth: 0 }}>
          <span className="eyebrow" style={{ color: c }}>
            Neurone · {equipe}
          </span>
          <span style={{ fontFamily: "var(--font-head)", fontSize: 20, fontWeight: 700, overflowWrap: "anywhere" }}>{f.titre}</span>
        </div>
        <button type="button" className="close" aria-label="Fermer la carte" onClick={onFermer}>
          ×
        </button>
      </div>
      <div className="row" style={{ gap: 6 }}>
        {f.tags.map((t) => (
          <PastilleTag key={t} nom={t} />
        ))}
        <BadgeSource source={f.source} />
        <span className="tag">{pluriel(f.mots, "mot", "mots")}</span>
        <span className="tag">{f.quand}</span>
      </div>
      <span style={{ fontSize: 12, color: "var(--text-2)" }}>
        {voisins.length ? `${pluriel(voisins.length, "synapse", "synapses")} vers :` : "Neurone isolé : aucune synapse pour l'instant"}
      </span>
      {voisins.length > 0 && (
        <div className="stack-sm" style={{ gap: 6 }}>
          {voisins.slice(0, 5).map((n) => (
            <span key={n.id} className="row" style={{ gap: 8, fontSize: 14, flexWrap: "nowrap" }}>
              <span style={{ width: 14, height: 2, borderRadius: 2, flexShrink: 0, background: syn, boxShadow: halo(syn, 6) }} aria-hidden="true" />
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{n.titre}</span>
            </span>
          ))}
        </div>
      )}
      <div className="row">
        <Link className="btn btn-primary btn-sm" href={`/fiches/${f.id}`}>
          Ouvrir la fiche
        </Link>
        <Link className="btn btn-violet btn-sm" href={`/fiches/${f.id}#relier`}>
          Relier à…
        </Link>
      </div>
    </div>
  );
}

/** Le Dashboard (E4), d'après docs/maquette-dashboard.html et prototype/dashboard.html. */
export function TableauDeBord({ donnees }: { donnees: DonneesCerveau }) {
  const mode = useModeCerveau();
  const [tag, setTag] = useState("");
  const [equipe, setEquipe] = useState("");
  const [selection, setSelection] = useState<number | null>(null);
  // Recherche de l'en-tête : les fiches trouvées s'illuminent dans le cerveau (titre, tags, contenu).
  const [recherche, setRecherche] = useState("");
  // Vue admin : un département cliqué dans la légende est mis en valeur (sa zone plus lumineuse).
  const [equipeEnValeur, setEquipeEnValeur] = useState<number | null>(null);
  useEffect(() => {
    const ecouter = (e: Event) => setRecherche(String((e as CustomEvent<string>).detail ?? ""));
    window.addEventListener("pb-recherche", ecouter);
    return () => window.removeEventListener("pb-recherche", ecouter);
  }, []);
  const terme = normaliser(recherche.trim());
  const trouvees = useMemo(
    () => (terme ? new Set(donnees.fiches.filter((f) => f.texte.includes(terme)).map((f) => f.id)) : null),
    [terme, donnees.fiches],
  );
  const effacerRecherche = () => {
    setRecherche("");
    window.dispatchEvent(new CustomEvent("pb-recherche-effacer"));
  };
  // Le cerveau occupe toute la zone centrale (comme dans la maquette) : les commandes et la légende,
  // en pastilles de verre, sont posées par-dessus. La zone fait la hauteur de l'écran visible.
  const zone = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLElement>(null);
  const cadre = useCallback(() => scene.current, []);
  const commandes = useRef<CommandesCerveau | null>(null);
  const admin = donnees.admin;

  const toile = useMemo(
    () => ({
      admin,
      idEquipe: donnees.idEquipe,
      equipes: donnees.equipes,
      fiches: donnees.fiches.map((f) => ({ id: f.id, titre: f.titre, tags: f.tags, idEquipe: f.idEquipe })),
      liens: donnees.liens,
    }),
    [admin, donnees],
  );
  const etat = useMemo<EtatCerveau>(
    () => ({ mode, tag, team: equipe, surbrillance: trouvees, equipeEnValeur: admin ? equipeEnValeur : null }),
    [mode, tag, equipe, trouvees, equipeEnValeur, admin],
  );
  const onSelect = useCallback((id: number | null) => setSelection(id), []);

  /* ---- Chiffres : calculés, jamais stockés, sur les fiches visibles (et filtrées) ---- */
  const s = useMemo(() => {
    // Équipe comptée : le filtre « Toutes les équipes », ou le département cliqué dans la légende (vue admin).
    const equipeComptee = equipe || (admin && equipeEnValeur !== null ? String(equipeEnValeur) : "");
    const liste = donnees.fiches.filter((f) => (!tag || f.tags.includes(tag)) && (!equipeComptee || String(f.idEquipe) === equipeComptee));
    const ids = new Set(liste.map((f) => f.id));
    const liens = donnees.liens.filter(([a, b]) => ids.has(a) && ids.has(b));
    const relies = new Set(donnees.liens.flatMap(([a, b]) => [a, b]));
    const isolees = liste.filter((f) => !relies.has(f.id)).length;
    const mots = liste.reduce((t, f) => t + f.mots, 0);
    const sante = liste.length ? Math.round(((liste.length - isolees) / liste.length) * 100) : 0;
    const parJour: Record<number, number> = {};
    for (const f of liste) parJour[f.jour] = (parJour[f.jour] ?? 0) + 1;
    let serie = 0;
    while (parJour[serie]) serie++;
    let max14 = 1;
    for (let k = 0; k < 14; k++) max14 = Math.max(max14, parJour[k] ?? 0);
    const moisCi = liste.filter((f) => f.jour < 30).length;
    const sources = SOURCES.map((src) => {
      const c = liste.filter((f) => f.source === src).length;
      return { src, c, pct: liste.length ? Math.round((c / liste.length) * 100) : 0 };
    });
    let repartition: { nom: string; couleur: string; n: number }[];
    if (admin) {
      repartition = donnees.equipes
        .map((e) => ({ nom: e.nom, couleur: couleurEquipe(e.id), n: liste.filter((f) => f.idEquipe === e.id).length }))
        .filter((r) => r.n > 0);
    } else {
      const c: Record<string, number> = {};
      for (const f of liste) for (const t of f.tags) c[t] = (c[t] ?? 0) + 1;
      repartition = Object.keys(c)
        .sort((a, b) => c[b] - c[a] || a.localeCompare(b, "fr"))
        .map((t) => ({ nom: t, couleur: couleurTag(t), n: c[t] }));
    }
    const recents = [...liste].sort((a, b) => a.jour - b.jour || b.id - a.id).slice(0, 4);
    return { liste, liens, isolees, mots, sante, parJour, serie, max14, moisCi, sources, repartition, recents };
  }, [donnees, tag, equipe, admin, equipeEnValeur]);

  const niveaux = ["var(--heat-0)", "var(--heat-1)", "var(--heat-2)", "var(--heat-3)", "var(--heat-4)"];
  const tagsLegende = useMemo(
    () => [...new Set(donnees.fiches.flatMap((f) => f.tags))].sort((a, b) => a.localeCompare(b, "fr")).slice(0, 8),
    [donnees.fiches],
  );
  const vide = donnees.fiches.length === 0;
  const ouvrir = (id: number) => {
    commandes.current?.face(id);
    commandes.current?.select(id);
  };

  return (
    <main className="dash" aria-label="Dashboard">
      <ToileCerveau
        donnees={toile}
        etat={etat}
        onSelect={onSelect}
        cadre={cadre}
        commandesRef={commandes}
        label="Cerveau 3D de l'organisation : chaque lobe a sa couleur, chaque point lumineux est une fiche, chaque filament un lien"
      />
      <div className="dash-grid">
        {/* ---------- Panneau gauche ---------- */}
        <aside className="panel violet" aria-label="Chiffres du cerveau" data-visite="chiffres">
          <div className="stack-sm" style={{ gap: 6 }}>
            <span className="eyebrow">
              {!admin
                ? `Vue membre · équipe ${donnees.nomEquipe ?? ""}`
                : equipeEnValeur !== null && !equipe
                  ? `Vue admin · département ${donnees.equipes.find((e) => e.id === equipeEnValeur)?.nom ?? ""}`
                  : "Vue admin · toute l'organisation"}
            </span>
            <span style={{ fontFamily: "var(--font-title)", fontSize: 17, fontWeight: 700, letterSpacing: "0.06em", overflowWrap: "anywhere" }}>
              CERVEAU DE {donnees.organisation.nom.toUpperCase()}
            </span>
            <span style={{ fontSize: 13, color: "var(--text-2)" }}>Créé le {donnees.organisation.creeLe}</span>
          </div>
          <div className="grille-2">
            <div className="tile">
              <span className="val">{s.liste.length.toLocaleString("fr-FR")}</span>
              <span className="lab">Fiches</span>
            </div>
            <div className="tile">
              <span className="val" style={{ color: "var(--link)" }}>
                {s.liens.length.toLocaleString("fr-FR")}
              </span>
              <span className="lab">Liens</span>
            </div>
            <div className="tile">
              <span className="val">{s.mots.toLocaleString("fr-FR")}</span>
              <span className="lab">Mots</span>
            </div>
            <div className="tile">
              <span className="val" style={{ color: "var(--violet)" }}>
                {donnees.organisation.jours.toLocaleString("fr-FR")}
              </span>
              <span className="lab">Jours</span>
            </div>
          </div>
          <div className="ring-block">
            <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
              <circle cx="32" cy="32" r="26" fill="none" style={{ stroke: "color-mix(in srgb, var(--green) 15%, transparent)" }} strokeWidth="6" />
              <circle
                cx="32"
                cy="32"
                r="26"
                fill="none"
                style={{ stroke: "var(--green)" }}
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={`${(s.sante / 100) * 163.4} 200`}
                transform="rotate(-90 32 32)"
              />
              <text x="32" y="37" textAnchor="middle" style={{ fill: "var(--text)" }} fontFamily="var(--font-mono)" fontSize="15" fontWeight="700">
                {s.sante}%
              </text>
            </svg>
            <div className="stack-sm" style={{ gap: 2 }}>
              <span style={{ fontSize: 12, color: "var(--text-2)" }}>Santé du cerveau</span>
              <span style={{ fontSize: 15, fontWeight: 600 }}>{s.sante} % des fiches sont reliées</span>
              <span style={{ fontSize: 12, color: "var(--green-text)" }}>{pluriel(s.isolees, "fiche isolée", "fiches isolées")}</span>
            </div>
          </div>
          <div className="stack-sm" style={{ gap: 10 }}>
            <div className="row-between">
              <span className="block-title">{admin ? "Répartition par équipe" : "Répartition par tag"}</span>
              <span className="mono" style={{ fontSize: 12, color: "var(--text-2)" }}>
                {admin ? pluriel(s.repartition.length, "équipe", "équipes") : pluriel(s.repartition.length, "tag", "tags")}
              </span>
            </div>
            {s.repartition.length > 0 && (
              <>
                <div className="rep-bar" aria-hidden="true">
                  {s.repartition.map((r) => (
                    <span key={r.nom} style={{ flex: r.n, background: r.couleur, boxShadow: halo(r.couleur, 10) }} />
                  ))}
                </div>
                <div className="rep-list">
                  {s.repartition.map((r) => (
                    <span key={r.nom} className="item-rep">
                      <span className="dot" style={{ width: 9, height: 9, background: r.couleur, boxShadow: halo(r.couleur) }} aria-hidden="true" />
                      <span className="name">{r.nom}</span>
                      <span className="mono" style={{ color: "var(--text-2)" }}>
                        {r.n}
                      </span>
                    </span>
                  ))}
                </div>
              </>
            )}
          </div>
        </aside>

        {/* ---------- Le cerveau ---------- */}
        <section className="stage" ref={scene} aria-label="Cerveau" data-visite="cerveau">
          <div className="stage-top">
            <div className="left">
              <span className="glass-pill" style={{ borderColor: "var(--green-line)", color: "var(--green-text)" }}>
                <span className="live-dot" aria-hidden="true" />
                Actif · {pluriel(s.liste.length, "neurone", "neurones")} ·{" "}
                {admin ? pluriel(donnees.equipes.length, "lobe", "lobes") : "ta zone"}
              </span>
              <CommandesFiltres partie="couleurs" donnees={donnees} mode={mode} tag={tag} equipe={equipe} setTag={setTag} setEquipe={setEquipe} />
              {trouvees && (
                <span className="glass-pill pastille-recherche" role="status">
                  {trouvees.size
                    ? `${pluriel(trouvees.size, "fiche trouvée", "fiches trouvées")} pour « ${recherche.trim()} »`
                    : `Aucune fiche pour « ${recherche.trim()} »`}
                  <button type="button" className="effacer" onClick={effacerRecherche} aria-label="Effacer la recherche">
                    ×
                  </button>
                </span>
              )}
            </div>
            <div className="right">
              <div className="ligne">
                <Link className="glass-pill" href="/export" style={{ textDecoration: "none" }}>
                  ⇩ Exporter
                </Link>
                <Link className="glass-pill" href="/cerveau" style={{ textDecoration: "none", color: "var(--link)" }}>
                  ⤢ Agrandir
                </Link>
              </div>
              {/* Filtres juste sous Exporter et Agrandir */}
              <div className="ligne">
                <CommandesFiltres partie="filtres" donnees={donnees} mode={mode} tag={tag} equipe={equipe} setTag={setTag} setEquipe={setEquipe} />
              </div>
            </div>
          </div>
          <div id="center" ref={zone}>
            {vide ? (
              <div className="empty-brain">
                <span style={{ fontFamily: "var(--font-head)", fontSize: 18, fontWeight: 700 }}>Ton cerveau attend sa première idée</span>
                <span className="muted">Crée une fiche : elle apparaîtra ici comme un neurone.</span>
                <Link className="btn btn-primary" href="/fiches/nouvelle">
                  + Nouvelle fiche
                </Link>
              </div>
            ) : (
              selection !== null && <CarteNeurone donnees={donnees} id={selection} onFermer={() => commandes.current?.select(null)} />
            )}
          </div>
          <div className="stage-bottom">
            <div className="legend">
              {mode === "tag" ? (
                <>
                  {tagsLegende.map((t) => (
                    <span key={t} className="glass-pill">
                      <span className="dot" style={{ background: couleurTag(t), boxShadow: halo(couleurTag(t)) }} aria-hidden="true" />#{t}
                    </span>
                  ))}
                  <span className="glass-pill">
                    <span className="dot" style={{ background: "var(--no-tag)" }} aria-hidden="true" />
                    sans tag
                  </span>
                </>
              ) : admin ? (
                <>
                <button
                  type="button"
                  className="glass-pill pastille-equipe"
                  aria-pressed={equipeEnValeur === null}
                  title="Voir tout le cerveau"
                  onClick={() => setEquipeEnValeur(null)}
                >
                  Tous les départements
                </button>
                {donnees.equipes.map((e) => {
                  const actif = equipeEnValeur === e.id;
                  return (
                    <button
                      key={e.id}
                      type="button"
                      className="glass-pill pastille-equipe"
                      aria-pressed={actif}
                      title={actif ? "Tout le cerveau" : `Mettre en valeur la zone ${e.nom}`}
                      style={actif ? { borderColor: couleurEquipe(e.id), boxShadow: halo(couleurEquipe(e.id), 12) } : undefined}
                      onClick={() => setEquipeEnValeur(actif ? null : e.id)}
                    >
                      <span className="dot" style={{ background: couleurEquipe(e.id), boxShadow: halo(couleurEquipe(e.id)) }} aria-hidden="true" />
                      {e.nom}
                    </button>
                  );
                })}
                </>
              ) : (
                <>
                  {donnees.idEquipe !== null && (
                    <span className="glass-pill" style={{ borderColor: couleurEquipe(donnees.idEquipe) }}>
                      <span
                        className="dot"
                        style={{ background: couleurEquipe(donnees.idEquipe), boxShadow: halo(couleurEquipe(donnees.idEquipe)) }}
                        aria-hidden="true"
                      />
                      {donnees.nomEquipe} · ta zone
                    </span>
                  )}
                  <span className="glass-pill">
                    <span className="dot" style={{ background: "var(--off-zone)" }} aria-hidden="true" />7 autres lobes
                    <span style={{ color: "var(--help)" }}>non accessibles</span>
                  </span>
                </>
              )}
            </div>
            <span className="glass-pill hint-mouse" style={{ fontSize: 12, color: "var(--help)" }}>
              Glisse pour tourner autour du cerveau · survole ou clique un neurone
            </span>
            <span className="glass-pill hint-touch" style={{ fontSize: 12, color: "var(--help)" }}>
              Glisse pour tourner · touche un neurone
            </span>
          </div>
        </section>

        {/* ---------- Panneau droit ---------- */}
        <aside className="panel right" aria-label="Activité" data-visite="activite">
          <div className="today">
            <div className="stack-sm" style={{ gap: 2 }}>
              <span style={{ fontSize: 12, color: "var(--text-2)" }}>Aujourd&apos;hui</span>
              <span className="mono" style={{ fontSize: 34, fontWeight: 700, color: "var(--cyan)" }}>
                {s.parJour[0] ?? 0}
              </span>
              <span style={{ fontSize: 12, color: "var(--text-2)" }}>neurones créés</span>
            </div>
            <div className="spark" role="img" aria-label="Fiches créées sur les 14 derniers jours">
              {Array.from({ length: 14 }, (_, i) => 13 - i).map((d) => {
                const c = s.parJour[d] ?? 0;
                return (
                  <span
                    key={d}
                    style={{
                      height: 4 + (c / s.max14) * 40,
                      background: d === 0 ? "var(--cyan)" : `color-mix(in srgb, var(--cyan) ${Math.round((0.22 + (c / s.max14) * 0.45) * 100)}%, transparent)`,
                    }}
                  />
                );
              })}
            </div>
          </div>
          <div className="grille-2">
            <div className="tile">
              <span className="lab">Série</span>
              <span className="mono" style={{ fontSize: 18, fontWeight: 700, color: "var(--green)" }}>
                {pluriel(s.serie, "jour", "jours")}
              </span>
            </div>
            <div className="tile">
              <span className="lab">Ce mois-ci</span>
              <span className="mono" style={{ fontSize: 18, fontWeight: 700, color: "var(--violet)" }}>
                {pluriel(s.moisCi, "fiche", "fiches")}
              </span>
            </div>
          </div>
          <div className="stack-sm">
            <div className="row-between">
              <span className="block-title">Activité</span>
              <span style={{ fontSize: 12, color: "var(--text-2)" }}>18 semaines</span>
            </div>
            <div className="heat" role="img" aria-label="Carte d'activité sur 18 semaines">
              {Array.from({ length: 126 }, (_, i) => 125 - i).map((d) => (
                <span key={d} style={{ background: niveaux[Math.min(4, s.parJour[d] ?? 0)] }} title={`${s.parJour[d] ?? 0} fiche(s)`} />
              ))}
            </div>
          </div>
          <div className="stack-sm">
            <span className="block-title">Sources</span>
            {s.sources.map((o) => (
              <div key={o.src} className="src-row">
                <span style={{ width: 62, color: "var(--text-3)" }}>{SOURCE_INFO[o.src].libelle}</span>
                <span className="track">
                  <span style={{ width: `${o.pct}%`, background: SOURCE_INFO[o.src].couleur, boxShadow: halo(SOURCE_INFO[o.src].couleur) }} />
                </span>
                <span className="mono" style={{ width: 26, textAlign: "right", color: "var(--text-2)" }}>
                  {o.c}
                </span>
              </div>
            ))}
          </div>
          <div className="stack-sm">
            <span className="block-title">Derniers neurones</span>
            {s.recents.length ? (
              s.recents.map((f) => (
                <button key={f.id} type="button" className="recent" onClick={() => ouvrir(f.id)}>
                  <span className="dot" style={{ background: couleurEquipe(f.idEquipe), boxShadow: halo(couleurEquipe(f.idEquipe)) }} aria-hidden="true" />
                  <span className="t">{f.titre}</span>
                  <span style={{ fontSize: 11, color: "var(--help)" }}>{f.quand}</span>
                </button>
              ))
            ) : (
              <span className="help">Aucune fiche pour l&apos;instant.</span>
            )}
          </div>
          <Link className="btn btn-dashed" href="/fiches?isolees=1">
            Relier {pluriel(s.isolees, "neurone isolé", "neurones isolés")}
            <span aria-hidden="true">→</span>
          </Link>
        </aside>
      </div>
      <VisiteGuidee admin={admin} />
    </main>
  );
}
