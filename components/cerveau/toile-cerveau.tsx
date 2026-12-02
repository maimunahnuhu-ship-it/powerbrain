"use client";

import { useEffect, useRef } from "react";
// Moteur en JavaScript, repris tel quel du prototype et de la maquette validée.
import { creerCerveau } from "./moteur";

export type EtatCerveau = {
  mode: "equipe" | "tag" | "unie";
  tag: string;
  team: string;
  /** Fiches trouvées par la recherche : elles s'illuminent, les autres pâlissent (null = pas de recherche). */
  surbrillance?: Set<number> | null;
  /** Vue admin : équipe cliquée dans la légende, sa zone est mise en valeur. */
  equipeEnValeur?: number | null;
};
export type FicheCerveau = { id: number; titre: string; tags: string[]; idEquipe: number };
export type DonneesToile = {
  admin: boolean;
  idEquipe: number | null;
  equipes: { id: number; nom: string }[];
  fiches: FicheCerveau[];
  liens: [number, number][];
};
export type CommandesCerveau = { select: (id: number | null) => void; face: (id: number) => void };

type Moteur = CommandesCerveau & { destroy: () => void };

/**
 * Le <canvas> du cerveau 3D. Le moteur est créé une fois, et recréé seulement si les données changent.
 * Les filtres et le mode de couleur sont lus à chaque image (getState), sans recréer le moteur.
 */
export function ToileCerveau({
  donnees,
  etat,
  onSelect,
  cadre,
  maxScale,
  cadrageGrandEcran = false,
  commandesRef,
  label,
}: {
  donnees: DonneesToile;
  etat: EtatCerveau;
  onSelect: (id: number | null) => void;
  /** Élément dont le cerveau suit la place, relu à chaque image (il peut changer avec la taille de l'écran). */
  cadre?: () => HTMLElement | null;
  maxScale?: number;
  /** Dashboard : à partir de 1800 px, cerveau cadré comme dans prototype/dashboard.html (plus petit, avec de la marge). */
  cadrageGrandEcran?: boolean;
  commandesRef?: React.RefObject<CommandesCerveau | null>;
  label: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const etatRef = useRef(etat);
  const onSelectRef = useRef(onSelect);
  useEffect(() => {
    etatRef.current = etat;
    onSelectRef.current = onSelect;
  });

  useEffect(() => {
    if (!canvas.current) return;
    const moteur = creerCerveau(canvas.current, {
      donnees,
      getState: () => etatRef.current,
      onSelect: (f: { id: number } | null) => onSelectRef.current(f ? f.id : null),
      stage: cadre,
      maxScale,
      cadrageGrandEcran,
    }) as Moteur;
    if (commandesRef) commandesRef.current = { select: (id) => moteur.select(id), face: (id) => moteur.face(id) };
    return () => {
      moteur.destroy();
      if (commandesRef) commandesRef.current = null;
    };
  }, [donnees, cadre, maxScale, cadrageGrandEcran, commandesRef]);

  return <canvas ref={canvas} role="img" aria-label={label} />;
}
