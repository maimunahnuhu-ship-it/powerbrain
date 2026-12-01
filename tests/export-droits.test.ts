import { describe, it, expect } from "vitest";
import { nomSur, nomUnique, lienObsidian, dossiersExport } from "@/lib/export-regles";
import { peutModifier, peutSupprimer, peutDupliquer } from "@/lib/droits";
import type { Profil } from "@/lib/auth";
import type { Fiche } from "@/lib/fiches";

const INTERDITS_WINDOWS = /[<>:"/\\|?*\u0000-\u001f]/;

const fiche = (id: number, p: Partial<Fiche> = {}): Fiche => ({
  id,
  titre: `Fiche ${id}`,
  contenu: "Contenu.",
  tags: [],
  idEquipe: 1,
  idAuteur: "u-lea",
  source: "main",
  urlSource: null,
  createdAt: `2026-11-0${id}T10:00:00Z`,
  ...p,
});

describe("6. Export", () => {
  it("noms de fichiers sans caractères interdits sous Windows", () => {
    for (const t of ['Quoi ? Pourquoi : "ça"', "a/b\\c|d*e<f>g", "Tabulation\tici", "Lien [[x]] #tag ^bloc"]) {
      const n = nomSur(t);
      expect(n).not.toMatch(INTERDITS_WINDOWS);
      expect(n).not.toMatch(/[#^[\]]/); // gênent les liens Obsidian
    }
    expect(nomSur("Fin avec point. ")).toBe("Fin avec point");
    expect(nomSur("CON")).toBe("CON_"); // nom réservé de Windows
    expect(nomSur("   ")).toBe("Sans titre");
    expect(nomSur("x".repeat(300)).length).toBeLessThanOrEqual(100);
  });

  it("noms uniques (sans tenir compte des majuscules)", () => {
    const pris = new Set<string>();
    expect(nomUnique("Roadmap", pris)).toBe("Roadmap");
    expect(nomUnique("roadmap", pris)).toBe("roadmap (2)");
    expect(nomUnique("Roadmap", pris)).toBe("Roadmap (3)");
  });

  it("liens au format [[Équipe/Titre]]", () => {
    expect(lienObsidian("Produit", "Roadmap T1")).toBe("[[Produit/Roadmap T1]]");

    const dossiers = dossiersExport(
      [
        { id: 1, nom: "Produit" },
        { id: 2, nom: "Ventes : B2B" },
      ],
      [fiche(1, { titre: "Roadmap" }), fiche(2, { titre: "Retours ? clients" }), fiche(3, { titre: "roadmap" }), fiche(4, { titre: "Démo", idEquipe: 2 })],
      [[1, 2]],
      { "u-lea": "Léa Martin" },
    );
    expect(dossiers.map((d) => d.dossier)).toEqual(["Produit", "Ventes - B2B"]);
    const produit = dossiers[0];
    // « Roadmap » (la plus ancienne) garde le nom sans numéro ; « roadmap » devient « roadmap (2) ».
    expect(Object.fromEntries(produit.fichiers.map((f) => [f.idFiche, f.nom]))).toEqual({
      1: "Roadmap.md",
      2: "Retours - clients.md",
      3: "roadmap (2).md",
    });
    expect(produit.liens).toBe(1);
    const roadmap = produit.fichiers.find((f) => f.idFiche === 1)!;
    expect(roadmap.contenu).toContain("- [[Produit/Retours - clients]]");
    expect(roadmap.contenu).toContain('auteur: "Léa Martin"');
    const retours = produit.fichiers.find((f) => f.idFiche === 2)!;
    expect(retours.contenu).toContain("- [[Produit/Roadmap]]");
    expect(produit.fichiers.find((f) => f.idFiche === 3)!.contenu).toContain("_Aucune fiche reliée._");
    for (const d of dossiers) for (const f of d.fichiers) expect(f.nom).not.toMatch(INTERDITS_WINDOWS);
  });
});

describe("7. Droits côté app", () => {
  const profil = (p: Partial<Profil>): Profil => ({
    id: "u-lea",
    firstname: null,
    lastname: null,
    email: "lea@test",
    role: "membre",
    idOrganisation: 1,
    idEquipe: 1,
    organisation: "Org",
    equipe: "Produit",
    ...p,
  });
  const orga = [
    { id: 1, nom: "Produit" },
    { id: 2, nom: "Marketing" },
  ];
  const membre = profil({});
  const admin = profil({ id: "u-admin", role: "admin" });
  const saFiche = fiche(1, { idAuteur: "u-lea", idEquipe: 1 });
  const ficheCollegue = fiche(2, { idAuteur: "u-tom", idEquipe: 1 });
  const autreEquipe = fiche(3, { idAuteur: "u-tom", idEquipe: 2 });
  const autreOrga = fiche(4, { idAuteur: "u-x", idEquipe: 99 });

  it("modifier : les membres de l'équipe de la fiche, et l'admin de l'organisation", () => {
    expect(peutModifier(membre, saFiche, orga)).toBe(true);
    expect(peutModifier(membre, ficheCollegue, orga)).toBe(true);
    expect(peutModifier(membre, autreEquipe, orga)).toBe(false);
    expect(peutModifier(admin, autreEquipe, orga)).toBe(true);
    expect(peutModifier(admin, autreOrga, orga)).toBe(false);
  });

  it("supprimer : l'auteur (dans son équipe), et l'admin de l'organisation", () => {
    expect(peutSupprimer(membre, saFiche, orga)).toBe(true);
    expect(peutSupprimer(membre, ficheCollegue, orga)).toBe(false);
    expect(peutSupprimer(membre, autreEquipe, orga)).toBe(false);
    // Auteur d'une fiche restée dans une autre équipe (il a changé d'équipe) : plus le droit.
    expect(peutSupprimer(membre, fiche(5, { idAuteur: "u-lea", idEquipe: 2 }), orga)).toBe(false);
    expect(peutSupprimer(admin, ficheCollegue, orga)).toBe(true);
    expect(peutSupprimer(admin, autreEquipe, orga)).toBe(true);
    expect(peutSupprimer(admin, autreOrga, orga)).toBe(false);
  });

  it("dupliquer vers une autre équipe : l'admin seulement", () => {
    expect(peutDupliquer(admin)).toBe(true);
    expect(peutDupliquer(membre)).toBe(false);
  });
});
