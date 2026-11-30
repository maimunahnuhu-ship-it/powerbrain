"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { couleurTag } from "@/lib/fiches-regles";
import { PointEquipe } from "./pastilles";

export type FicheResume = { id: number; titre: string; tags: string[]; idEquipe: number };
type Equipe = { id: number; nom: string };

/**
 * Barre latérale des fiches (ecrans.md § 0, M13) : fiches rangées par tag, dans des menus dépliables.
 * Une fiche à plusieurs tags apparaît sous chacun ; « Sans tag » pour les autres.
 * Pour l'admin : un premier niveau par équipe. La fiche ouverte est mise en évidence.
 * Sur tablette et mobile, elle est repliée (bouton « Mes fiches par tag »).
 */
export function BarreLaterale({ admin, equipes, fiches }: { admin: boolean; equipes: Equipe[]; fiches: FicheResume[] }) {
  const chemin = usePathname();
  const m = chemin.match(/^\/fiches\/(\d+)/);
  const idActif = m ? Number(m[1]) : null;
  const [ouverte, setOuverte] = useState(false);
  const active = idActif ? fiches.find((f) => f.id === idActif) : undefined;

  return (
    <aside className={`panel violet sidebar${ouverte ? " open" : ""}`} aria-label="Fiches rangées par tag">
      <h2>
        <button type="button" className="sidebar-toggle" aria-expanded={ouverte} onClick={() => setOuverte((o) => !o)}>
          {admin ? "Fiches par équipe et par tag" : "Mes fiches par tag"}
          <span className="chev" aria-hidden="true">
            ▾
          </span>
        </button>
      </h2>
      <div className="sidebar-body">
        {!fiches.length ? (
          <p className="help">Aucune fiche pour l&apos;instant.</p>
        ) : admin ? (
          equipes.map((e) => {
            const liste = fiches.filter((f) => f.idEquipe === e.id);
            if (!liste.length) return null;
            return (
              <details key={e.id} className="team-group" open={active?.idEquipe === e.id}>
                <summary>
                  <PointEquipe idEquipe={e.id} />
                  {e.nom}
                  <span className="count">{liste.length}</span>
                </summary>
                <div>
                  <ParTag fiches={liste} idActif={idActif} />
                </div>
              </details>
            );
          })
        ) : (
          <ParTag fiches={fiches} idActif={idActif} />
        )}
      </div>
    </aside>
  );
}

function ParTag({ fiches, idActif }: { fiches: FicheResume[]; idActif: number | null }) {
  const groupes = new Map<string, FicheResume[]>();
  const sansTag: FicheResume[] = [];
  for (const f of fiches) {
    if (!f.tags.length) sansTag.push(f);
    for (const t of f.tags) groupes.set(t, [...(groupes.get(t) ?? []), f]);
  }
  const noms = [...groupes.keys()].sort((a, b) => a.localeCompare(b, "fr"));
  const menu = (cle: string, libelle: string, couleur: string, liste: FicheResume[]) => {
    const triee = [...liste].sort((a, b) => a.titre.localeCompare(b.titre, "fr"));
    return (
      <details key={cle} open={triee.some((f) => f.id === idActif)}>
        <summary>
          <span className="dot" style={{ background: couleur }} aria-hidden="true" />
          {libelle}
          <span className="count">{triee.length}</span>
        </summary>
        <ul>
          {triee.map((f) => (
            <li key={f.id}>
              <Link href={`/fiches/${f.id}`} aria-current={f.id === idActif ? "page" : undefined}>
                {f.titre}
              </Link>
            </li>
          ))}
        </ul>
      </details>
    );
  };
  return (
    <>
      {noms.map((t) => menu("t-" + t, t, couleurTag(t), groupes.get(t)!))}
      {sansTag.length > 0 && menu("sans-tag", "Sans tag", "var(--no-tag)", sansTag)}
    </>
  );
}
