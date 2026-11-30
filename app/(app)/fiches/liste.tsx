"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { SOURCES, SOURCE_INFO, couleurEquipe, halo, type Source } from "@/lib/fiches-regles";
import { BadgeSource, PastilleTag, PointEquipe } from "@/components/fiches/pastilles";

type FicheListe = {
  id: number;
  titre: string;
  contenu: string;
  tags: string[];
  idEquipe: number;
  source: Source;
  /** « aujourd'hui », « hier », « il y a 3 j » : calculé côté serveur. */
  quand: string;
  liens: number;
};
type Filtres = { q: string; tag: string; source: string; equipe: string; isolees: boolean };

const normaliser = (s: string) =>
  s.toLocaleLowerCase("fr").normalize("NFD").replace(/[̀-ͯ]/g, "");

/** Liste des fiches avec recherche (titre, contenu, tags) et filtres (tag, source, équipe pour l'admin, isolées). */
export function ListeFiches({
  admin,
  equipes,
  fiches,
  initial,
}: {
  admin: boolean;
  equipes: { id: number; nom: string }[];
  fiches: FicheListe[];
  initial: Filtres;
}) {
  const [f, setF] = useState<Filtres>(initial);
  const maj = (p: Partial<Filtres>) => setF((x) => ({ ...x, ...p }));

  // Les filtres restent dans l'adresse : on peut recharger ou partager la page filtrée.
  useEffect(() => {
    const p = new URLSearchParams();
    if (f.q) p.set("q", f.q);
    if (f.tag) p.set("tag", f.tag);
    if (f.source) p.set("source", f.source);
    if (admin && f.equipe) p.set("equipe", f.equipe);
    if (f.isolees) p.set("isolees", "1");
    const s = p.toString();
    window.history.replaceState(window.history.state, "", "/fiches" + (s ? "?" + s : ""));
  }, [f, admin]);

  const tags = useMemo(
    () => [...new Set(fiches.flatMap((x) => x.tags))].sort((a, b) => a.localeCompare(b, "fr")),
    [fiches],
  );
  const nomEquipe = (id: number) => equipes.find((e) => e.id === id)?.nom ?? "";

  const terme = normaliser(f.q.trim());
  const resultat = fiches.filter((x) => {
    if (f.tag && !x.tags.includes(f.tag)) return false;
    if (f.source && x.source !== f.source) return false;
    if (admin && f.equipe && String(x.idEquipe) !== f.equipe) return false;
    if (f.isolees && x.liens > 0) return false;
    if (terme && !normaliser(`${x.titre} ${x.contenu} ${x.tags.join(" ")}`).includes(terme)) return false;
    return true;
  });
  const filtre = Boolean(terme || f.tag || f.source || (admin && f.equipe) || f.isolees);
  const effacer = () => setF({ q: "", tag: "", source: "", equipe: "", isolees: false });

  return (
    <>
      <form className="panel stack-sm" role="search" style={{ gap: 12 }} onSubmit={(e) => e.preventDefault()}>
        <div className="row filtres" style={{ alignItems: "flex-end" }}>
          <div className="field" style={{ flex: "1 1 260px" }}>
            <label htmlFor="q">Rechercher dans le titre, le contenu et les tags</label>
            <input className="input" id="q" type="search" placeholder="Ex. : persona, process, Reels…" value={f.q} onChange={(e) => maj({ q: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="f-tag">Tag</label>
            <select className="select" id="f-tag" value={f.tag} onChange={(e) => maj({ tag: e.target.value })}>
              <option value="">Tous les tags</option>
              {tags.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="f-source">Source</label>
            <select className="select" id="f-source" value={f.source} onChange={(e) => maj({ source: e.target.value })}>
              <option value="">Toutes les sources</option>
              {SOURCES.map((s) => (
                <option key={s} value={s}>
                  {SOURCE_INFO[s].libelle}
                </option>
              ))}
            </select>
          </div>
          {admin && (
            <div className="field">
              <label htmlFor="f-equipe">Équipe</label>
              <select className="select" id="f-equipe" value={f.equipe} onChange={(e) => maj({ equipe: e.target.value })}>
                <option value="">Toutes les équipes</option>
                {equipes.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.nom}
                  </option>
                ))}
              </select>
            </div>
          )}
          <label className="tag case-isolees">
            <input type="checkbox" checked={f.isolees} onChange={(e) => maj({ isolees: e.target.checked })} />
            Isolées seulement
          </label>
        </div>
      </form>

      <div className="row-between">
        <span className="muted" aria-live="polite">
          {resultat.length} {resultat.length > 1 ? "fiches" : "fiche"}
          {filtre ? (resultat.length > 1 ? " trouvées" : " trouvée") : ""}
        </span>
        {filtre && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={effacer}>
            Effacer les filtres
          </button>
        )}
      </div>

      {!fiches.length ? (
        <div className="empty">
          <span className="big">Aucune fiche pour l&apos;instant</span>
          <span>Ton cerveau est vide. Écris, dicte ou colle ta première idée.</span>
          <Link className="btn btn-primary" href="/fiches/nouvelle">
            Créer ma première fiche
          </Link>
        </div>
      ) : !resultat.length ? (
        <div className="empty">
          <span className="big">Aucune fiche ne correspond</span>
          <span>Essaie un autre mot, ou retire un filtre.</span>
          <button type="button" className="btn btn-ghost" onClick={effacer}>
            Effacer les filtres
          </button>
        </div>
      ) : (
        <div className="fiche-list">
          {resultat.map((x) => {
            const c = couleurEquipe(x.idEquipe);
            return (
              <Link key={x.id} className="fiche-row" href={`/fiches/${x.id}`}>
                <span className="bar" style={{ background: c, boxShadow: halo(c, 10) }} aria-hidden="true" />
                <div>
                  <h3>{x.titre}</h3>
                  {x.contenu && <p>{x.contenu}</p>}
                  <div className="row" style={{ gap: 6 }}>
                    {x.tags.map((t) => (
                      <PastilleTag key={t} nom={t} />
                    ))}
                  </div>
                </div>
                <div className="meta">
                  <BadgeSource source={x.source} />
                  {admin && (
                    <span className="row" style={{ gap: 6 }}>
                      <PointEquipe idEquipe={x.idEquipe} />
                      {nomEquipe(x.idEquipe)}
                    </span>
                  )}
                  <span>{x.quand}</span>
                  {x.liens ? <span>{x.liens > 1 ? `${x.liens} liens` : "1 lien"}</span> : <span className="badge badge-isolee">Isolée</span>}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
