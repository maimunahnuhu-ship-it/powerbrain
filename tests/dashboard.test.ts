import { describe, it, expect } from "vitest";
import { chiffresDashboard } from "@/lib/dashboard";
import { nombreMots } from "@/lib/fiches-regles";
import type { DonneesCerveau, NeuroneFiche } from "@/lib/cerveau";

const fiche = (id: number, p: Partial<NeuroneFiche> = {}): NeuroneFiche => ({
  id,
  titre: `Fiche ${id}`,
  tags: [],
  idEquipe: 1,
  source: "main",
  mots: 10,
  jour: 0,
  quand: "aujourd'hui",
  texte: "",
  ...p,
});
const donnees = (fiches: NeuroneFiche[], liens: [number, number][] = [], admin = true): DonneesCerveau => ({
  admin,
  idEquipe: 1,
  nomEquipe: "Produit",
  organisation: { nom: "Test", creeLe: "1 janvier 2026", jours: 10 },
  equipes: [
    { id: 1, nom: "Produit" },
    { id: 2, nom: "Marketing" },
  ],
  fiches,
  liens,
});

describe("5. Chiffres du Dashboard", () => {
  it("santé du cerveau = % de fiches reliées (arrondi), et fiches isolées", () => {
    // 4 fiches, 1 lien (1-2) : 2 reliées, 2 isolées → 50 %
    const s = chiffresDashboard(donnees([fiche(1), fiche(2), fiche(3), fiche(4)], [[1, 2]]), "", "", true);
    expect(s.isolees).toBe(2);
    expect(s.sante).toBe(50);
    expect(s.liens).toEqual([[1, 2]]);

    // 3 fiches, 1 lien : 2/3 = 66,7 % → 67
    expect(chiffresDashboard(donnees([fiche(1), fiche(2), fiche(3)], [[1, 2]]), "", "", true).sante).toBe(67);
  });

  it("aucune fiche → santé 0, rien d'isolé", () => {
    const s = chiffresDashboard(donnees([]), "", "", true);
    expect(s.sante).toBe(0);
    expect(s.isolees).toBe(0);
    expect(s.mots).toBe(0);
    expect(s.serie).toBe(0);
  });

  it("série de jours : jours d'affilée avec au moins une fiche, en partant d'aujourd'hui", () => {
    const serie = (jours: number[]) => chiffresDashboard(donnees(jours.map((j, i) => fiche(i + 1, { jour: j }))), "", "", true).serie;
    expect(serie([0, 1, 2, 4])).toBe(3); // aujourd'hui, hier, avant-hier ; trou le jour 3
    expect(serie([0, 0, 1])).toBe(2);
    expect(serie([1, 2, 3])).toBe(0); // rien aujourd'hui
    expect(serie([])).toBe(0);
  });

  it("mots : total des mots des fiches comptées", () => {
    const s = chiffresDashboard(donnees([fiche(1, { mots: 120 }), fiche(2, { mots: 30 })]), "", "", true);
    expect(s.mots).toBe(150);
    expect(nombreMots("Une idée = une fiche, pas deux.")).toBe(6);
    expect(nombreMots("l'export Markdown")).toBe(2);
    expect(nombreMots("")).toBe(0);
    expect(nombreMots(null)).toBe(0);
  });

  it("filtres tag et équipe : les chiffres ne comptent que les fiches filtrées", () => {
    const d = donnees(
      [fiche(1, { tags: ["seo"], idEquipe: 1, mots: 5 }), fiche(2, { tags: ["seo"], idEquipe: 2, mots: 7 }), fiche(3, { idEquipe: 2, mots: 100 })],
      [[2, 3]],
    );
    const parTag = chiffresDashboard(d, "seo", "", true);
    expect(parTag.liste.map((f) => f.id)).toEqual([1, 2]);
    expect(parTag.mots).toBe(12);
    const parEquipe = chiffresDashboard(d, "", "2", true);
    expect(parEquipe.liste.map((f) => f.id)).toEqual([2, 3]);
    expect(parEquipe.isolees).toBe(0);
    expect(parEquipe.sante).toBe(100);
    expect(parEquipe.repartition).toEqual([{ nom: "Marketing", couleur: "var(--lobe-2)", n: 2 }]);
  });
});
