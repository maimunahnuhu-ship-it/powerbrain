"use client";

import Link from "next/link";
import { useState } from "react";
import { PointEquipe } from "@/components/fiches/pastilles";

type Dossier = {
  idEquipe: number;
  nomEquipe: string;
  dossier: string;
  liens: number;
  fichiers: string[];
  exemple: string;
  nomExemple: string;
};

const MAX_PAR_DOSSIER = 6;

/** E10 : choix (admin), aperçu (fiches, liens, équipes, arborescence, exemple de fichier), téléchargement. */
export function ApercuExport({ admin, nomZip, dossiers }: { admin: boolean; nomZip: string; dossiers: Dossier[] }) {
  const [equipe, setEquipe] = useState("");
  const choisis = equipe ? dossiers.filter((d) => String(d.idEquipe) === equipe) : dossiers;
  const nbFiches = choisis.reduce((s, d) => s + d.fichiers.length, 0);
  const nbLiens = choisis.reduce((s, d) => s + d.liens, 0);
  const exemple = choisis.find((d) => d.exemple.includes("[[")) ?? choisis[0];
  const lien = `/export/telecharger${equipe ? `?equipe=${equipe}` : ""}`;

  if (!dossiers.length) {
    return (
      <div className="empty">
        <span className="big">Rien à exporter pour l&apos;instant</span>
        <span>Ton cerveau est vide. Crée une première fiche : elle sera dans le prochain export.</span>
        <Link className="btn btn-primary" href="/fiches/nouvelle">
          + Nouvelle fiche
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="grille-export">
        <section className="panel stack" aria-labelledby="h-quoi">
          <h2 id="h-quoi" className="titre-bloc">
            Ce qui sera exporté
          </h2>
          {admin && (
            <div className="field">
              <label htmlFor="portee">Équipes</label>
              <select className="select" id="portee" value={equipe} onChange={(e) => setEquipe(e.target.value)}>
                <option value="">Toutes les fiches de l&apos;organisation</option>
                {dossiers.map((d) => (
                  <option key={d.idEquipe} value={d.idEquipe}>
                    {d.nomEquipe}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="grille-3" aria-live="polite">
            <div className="tile">
              <span className="val">{nbFiches}</span>
              <span className="lab">{nbFiches > 1 ? "Fiches" : "Fiche"}</span>
            </div>
            <div className="tile">
              <span className="val" style={{ color: "var(--link)" }}>
                {nbLiens}
              </span>
              <span className="lab">{nbLiens > 1 ? "Liens" : "Lien"}</span>
            </div>
            <div className="tile">
              <span className="val" style={{ color: "var(--violet)" }}>
                {choisis.length}
              </span>
              <span className="lab">{choisis.length > 1 ? "Équipes" : "Équipe"}</span>
            </div>
          </div>
          <a className="btn btn-primary" href={lien} download>
            ⇩ Télécharger le .zip
          </a>
          <p className="help" style={{ margin: 0, overflowWrap: "anywhere" }}>
            Fichier : <span className="mono">{nomZip}</span>. Il contient aussi un README.md qui explique comment l&apos;ouvrir dans
            Obsidian ou le donner à une IA.
          </p>
        </section>

        <section className="panel violet stack" aria-labelledby="h-dossier">
          <h2 id="h-dossier" className="titre-bloc">
            Aperçu du dossier
          </h2>
          <pre className="arborescence">
            {nomZip}
            {"\n├─ README.md"}
            {choisis.map((d, i) => {
              const dernier = i === choisis.length - 1;
              const visibles = d.fichiers.slice(0, MAX_PAR_DOSSIER);
              const reste = d.fichiers.length - visibles.length;
              return (
                <span key={d.idEquipe}>
                  {`\n${dernier ? "└─" : "├─"} ${d.dossier}/`}
                  {visibles.map((f, j) => `\n${dernier ? "   " : "│  "} ${j === visibles.length - 1 && !reste ? "└─" : "├─"} ${f}`)}
                  {reste > 0 && `\n${dernier ? "   " : "│  "} └─ … et ${reste} autre${reste > 1 ? "s" : ""}`}
                </span>
              );
            })}
          </pre>
        </section>
      </div>

      {exemple && (
        <section className="panel stack" aria-labelledby="h-exemple">
          <h2 id="h-exemple" className="titre-bloc">
            Exemple de fichier :{" "}
            <span className="mono" style={{ fontSize: 14, color: "var(--link)" }}>
              <PointEquipe idEquipe={exemple.idEquipe} /> {exemple.dossier}/{exemple.nomExemple}
            </span>
          </h2>
          <pre className="arborescence markdown">{exemple.exemple}</pre>
        </section>
      )}
    </>
  );
}
