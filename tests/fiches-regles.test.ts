import { describe, it, expect } from "vitest";
import { suggestions, titreCite, ordreLien, titreDeCopie, type FichePourSuggestion } from "@/lib/fiches-regles";

/** Une fiche de test : équipe 1, sans tag ni url par défaut. */
const fiche = (id: number, p: Partial<FichePourSuggestion> = {}): FichePourSuggestion => ({
  id,
  titre: `Fiche ${id}`,
  contenu: "",
  tags: [],
  idEquipe: 1,
  source: "main",
  urlSource: null,
  ...p,
});
const ids = (r: ReturnType<typeof suggestions>) => r.map((s) => s.fiche.id);

describe("1. Suggestions de liens", () => {
  it("même tag → suggérée, avec la raison « même tag »", () => {
    const a = fiche(1, { tags: ["seo", "méthode"] });
    const r = suggestions(a, [fiche(2, { tags: ["seo"] }), fiche(3, { tags: ["autre"] })], new Set());
    expect(ids(r)).toEqual([2]);
    expect(r[0].raisons).toEqual([{ type: "tag", libelle: "même tag : seo", tag: "seo" }]);
  });

  it("titre cité en mots entiers, sans tenir compte des majuscules", () => {
    expect(titreCite("Roadmap", "On suit la ROADMAP du trimestre.")).toBe(true);
    expect(titreCite("Persona", "Voir « persona ».")).toBe(true);
    expect(titreCite("Art", "Il faut partir tôt.")).toBe(false); // « Art » ne matche PAS « partir »
    expect(titreCite("Art", "L'art de vendre")).toBe(true);
    expect(titreCite("Tests (v2)", "Les tests (v2) sont prêts")).toBe(true); // caractères spéciaux échappés
    expect(titreCite("", "texte")).toBe(false);
  });

  it("titre cité dans un sens ou dans l'autre", () => {
    const a = fiche(1, { titre: "Art", contenu: "Voir la fiche Roadmap." });
    const r = suggestions(a, [fiche(2, { titre: "Roadmap" }), fiche(3, { titre: "Partir", contenu: "Lié à l'art." }), fiche(4, { titre: "X", contenu: "partir" })], new Set());
    expect(ids(r).sort()).toEqual([2, 3]);
    expect(r.find((s) => s.fiche.id === 2)!.raisons[0].libelle).toBe("citée dans le contenu");
    expect(r.find((s) => s.fiche.id === 3)!.raisons[0].libelle).toBe("cite cette fiche");
  });

  it("même url_source non vide → suggérée ; url vide ou absente → non", () => {
    const a = fiche(1, { urlSource: "https://exemple.fr/page" });
    const r = suggestions(a, [fiche(2, { urlSource: "https://exemple.fr/page" }), fiche(3, { urlSource: "https://autre.fr" })], new Set());
    expect(ids(r)).toEqual([2]);
    expect(r[0].raisons[0].libelle).toBe("même page");

    const video = suggestions(fiche(1, { urlSource: "https://www.youtube.com/watch?v=abc" }), [fiche(2, { urlSource: "https://www.youtube.com/watch?v=abc" })], new Set());
    expect(video[0].raisons[0].libelle).toBe("même vidéo");

    const vides = suggestions(fiche(1, { urlSource: "  " }), [fiche(2, { urlSource: "  " }), fiche(3, { urlSource: null })], new Set());
    expect(vides).toEqual([]);
  });

  it("jamais la fiche elle-même, jamais une fiche déjà reliée, jamais une autre équipe", () => {
    const a = fiche(1, { tags: ["seo"] });
    const r = suggestions(
      a,
      [a, fiche(2, { tags: ["seo"] }), fiche(3, { tags: ["seo"], idEquipe: 2 }), fiche(4, { tags: ["seo"] })],
      new Set([4]),
    );
    expect(ids(r)).toEqual([2]);
  });

  it("les plus fortes d'abord (plus de raisons), puis par titre", () => {
    const a = fiche(1, { tags: ["a", "b"] });
    const r = suggestions(a, [fiche(2, { titre: "Zèbre", tags: ["a"] }), fiche(3, { titre: "Bateau", tags: ["a"] }), fiche(4, { titre: "Yak", tags: ["a", "b"] })], new Set());
    expect(ids(r)).toEqual([4, 3, 2]);
  });
});

describe("2. Lien : fiche_1 < fiche_2", () => {
  it("l'ordre est toujours respecté, quel que soit l'ordre donné", () => {
    expect(ordreLien(3, 8)).toEqual({ fiche1: 3, fiche2: 8 });
    expect(ordreLien(8, 3)).toEqual({ fiche1: 3, fiche2: 8 });
    for (let i = 0; i < 50; i++) {
      const a = Math.floor(Math.random() * 1000) + 1;
      const b = a + Math.floor(Math.random() * 1000) + 1;
      const { fiche1, fiche2 } = ordreLien(Math.random() < 0.5 ? a : b, Math.random() < 0.5 ? b : a);
      if (fiche1 !== fiche2) expect(fiche1).toBeLessThan(fiche2);
    }
  });
});

describe("3. Titre d'une copie", () => {
  it("titre libre → identique", () => {
    expect(titreDeCopie("Roadmap", ["Autre"])).toBe("Roadmap");
  });
  it("pris → « (copie) », puis « (copie 2) », « (copie 3) »", () => {
    expect(titreDeCopie("Roadmap", ["Roadmap"])).toBe("Roadmap (copie)");
    expect(titreDeCopie("Roadmap", ["Roadmap", "Roadmap (copie)"])).toBe("Roadmap (copie 2)");
    expect(titreDeCopie("Roadmap", ["Roadmap", "Roadmap (copie)", "Roadmap (copie 2)"])).toBe("Roadmap (copie 3)");
  });
  it("sans tenir compte des majuscules ni des espaces autour", () => {
    expect(titreDeCopie("Roadmap", [" roadmap "])).toBe("Roadmap (copie)");
  });
});
