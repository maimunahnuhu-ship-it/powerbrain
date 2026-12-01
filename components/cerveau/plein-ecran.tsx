"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { DonneesCerveau } from "@/lib/cerveau";
import { ThemeToggle } from "@/components/theme-toggle";
import { CarteNeurone, CommandesFiltres, useModeCerveau } from "./tableau-de-bord";
import { ToileCerveau, type CommandesCerveau, type EtatCerveau } from "./toile-cerveau";

/** E5 Cerveau plein écran (prototype/cerveau.html) : le cerveau seul, avec les commandes en haut et « Réduire ». */
export function CerveauPleinEcran({ donnees, focus }: { donnees: DonneesCerveau; focus: number | null }) {
  const mode = useModeCerveau();
  const [tag, setTag] = useState("");
  const [equipe, setEquipe] = useState("");
  const [selection, setSelection] = useState<number | null>(null);
  const commandes = useRef<CommandesCerveau | null>(null);

  const toile = useMemo(
    () => ({
      admin: donnees.admin,
      idEquipe: donnees.idEquipe,
      equipes: donnees.equipes,
      fiches: donnees.fiches.map((f) => ({ id: f.id, titre: f.titre, tags: f.tags, idEquipe: f.idEquipe })),
      liens: donnees.liens,
    }),
    [donnees],
  );
  const etat = useMemo<EtatCerveau>(() => ({ mode, tag, team: equipe }), [mode, tag, equipe]);
  const onSelect = useCallback((id: number | null) => setSelection(id), []);

  // « Voir dans le cerveau » : on tourne le cerveau vers le neurone, puis on l'ouvre.
  useEffect(() => {
    if (focus === null) return;
    const t1 = setTimeout(() => commandes.current?.face(focus), 50);
    const t2 = setTimeout(() => commandes.current?.select(focus), 350);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [focus]);

  return (
    <main className="plein-ecran" aria-label="Cerveau en plein écran">
      <ToileCerveau
        donnees={toile}
        etat={etat}
        onSelect={onSelect}
        maxScale={520}
        commandesRef={commandes}
        label="Cerveau 3D en plein écran : chaque point lumineux est une fiche, chaque filament un lien"
      />
      <div className="pe-haut">
        <div className="gauche">
          <Link className="glass-pill" href="/dashboard" style={{ textDecoration: "none", color: "var(--text)" }}>
            PowerBrain
          </Link>
          <CommandesFiltres donnees={donnees} mode={mode} tag={tag} equipe={equipe} setTag={setTag} setEquipe={setEquipe} />
        </div>
        <div className="row" style={{ gap: 8, flexWrap: "nowrap" }}>
          <Link className="glass-pill" href="/dashboard" style={{ textDecoration: "none", color: "var(--link)" }}>
            ⤡ Réduire
          </Link>
          <ThemeToggle />
        </div>
      </div>
      <div className="pe-centre">
        {donnees.fiches.length === 0 ? (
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
      <div className="pe-bas">
        <span className="glass-pill hint-mouse" style={{ fontSize: 12, color: "var(--help)" }}>
          Glisse pour tourner autour du cerveau · survole ou clique un neurone
        </span>
        <span className="glass-pill hint-touch" style={{ fontSize: 12, color: "var(--help)" }}>
          Glisse pour tourner · touche un neurone
        </span>
      </div>
    </main>
  );
}
