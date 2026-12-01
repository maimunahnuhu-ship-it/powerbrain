import { describe, it, expect } from "vitest";
import { zoneEquipe, indexTag, positionFiche, zoneOf, inside } from "@/lib/cerveau-regles";
import { couleurEquipe, couleurTag, ZONES } from "@/lib/fiches-regles";

describe("4. Cerveau", () => {
  it("zone d'une équipe = id modulo 8", () => {
    expect(zoneEquipe(1)).toBe(1);
    expect(zoneEquipe(8)).toBe(0);
    expect(zoneEquipe(13)).toBe(5);
    expect(zoneEquipe(16)).toBe(0);
    for (let id = 1; id < 200; id++) expect(zoneEquipe(id)).toBe(id % 8);
    expect(ZONES[zoneEquipe(10)]).toBe("Pariétal gauche");
    expect(couleurEquipe(10)).toBe("var(--lobe-2)");
  });

  it("couleur d'un tag stable : même nom → même couleur", () => {
    expect(couleurTag("seo")).toBe(couleurTag("seo"));
    expect(indexTag("seo")).toBe(("s".charCodeAt(0) + "e".charCodeAt(0) + "o".charCodeAt(0)) % 8);
    expect(couleurTag("seo")).toBe(`var(--lobe-${indexTag("seo")})`);
    for (const t of ["méthode", "clients", "process", "vidéo"]) {
      expect(indexTag(t)).toBeGreaterThanOrEqual(0);
      expect(indexTag(t)).toBeLessThan(8);
    }
    expect(couleurTag(null)).toBe("var(--no-tag)");
    expect(couleurTag("")).toBe("var(--no-tag)");
  });

  it("position d'une fiche stable : même id → même position", () => {
    for (const id of [1, 42, 1234]) {
      const zone = zoneEquipe(id);
      expect(positionFiche(id, zone)).toEqual(positionFiche(id, zone));
    }
    expect(positionFiche(42, 3)).not.toEqual(positionFiche(43, 3));
  });

  it("la position est dans le cerveau, dans le lobe de son équipe", () => {
    for (let id = 1; id <= 60; id++) {
      const zone = zoneEquipe(id);
      const [x, y, z] = positionFiche(id, zone);
      expect(zoneOf(x, y, z)).toBe(zone);
      expect(inside(x, y, z, 0.68)).toBe(true);
    }
  });

  it("deux équipes dans le même lobe : la fiche reste dans sa tranche (avant / arrière)", () => {
    const [, , z] = positionFiche(7, 1, [0.1, 0.4]);
    expect(z).toBeGreaterThanOrEqual(0.1);
    expect(z).toBeLessThanOrEqual(0.4);
  });
});
