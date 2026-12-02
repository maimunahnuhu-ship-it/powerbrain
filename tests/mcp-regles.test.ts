import { describe, it, expect } from "vitest";
import {
  cleAutorisee,
  correspond,
  extrait,
  memeTitre,
  nettoyerTags,
  ordreLien,
  referenceFiche,
  urlValide,
} from "../mcp-server/src/regles";

describe("9. Serveur MCP : règles des outils", () => {
  it("rechercher_fiches : titre, contenu ou tags, sans majuscules ni accents", () => {
    const f = { titre: "Stratégie de contenu", contenu: "Publier deux Reels par semaine.", tags: ["marketing"] };
    expect(correspond(f, "strategie")).toBe(true);
    expect(correspond(f, "REELS")).toBe(true);
    expect(correspond(f, "market")).toBe(true);
    expect(correspond(f, "budget")).toBe(false);
    expect(correspond(f, "")).toBe(true);
  });

  it("rechercher_fiches : un extrait court, centré sur le texte cherché", () => {
    const long = "début ".repeat(100) + "le mot recherché ici " + "fin ".repeat(100);
    const e = extrait(long, "recherché");
    expect(e.length).toBeLessThanOrEqual(202);
    expect(e).toContain("recherché");
    expect(e.startsWith("…")).toBe(true);
    expect(extrait("court", "x")).toBe("court");
  });

  it("lire_fiche / relier_fiches : une fiche se désigne par son numéro ou son titre", () => {
    expect(referenceFiche(12)).toEqual({ id: 12 });
    expect(referenceFiche("12")).toEqual({ id: 12 });
    expect(referenceFiche("#12")).toEqual({ id: 12 });
    expect(referenceFiche(" Roadmap T1 ")).toEqual({ titre: "Roadmap T1" });
  });

  it("creer_fiche : titre unique sans majuscules, tags nettoyés, url_source en http(s)", () => {
    expect(memeTitre("Roadmap T1", " roadmap t1 ")).toBe(true);
    expect(memeTitre("Roadmap T1", "Roadmap T2")).toBe(false);
    expect(nettoyerTags(["#SEO", "seo", " Idées ", ""])).toEqual(["seo", "idées"]);
    expect(urlValide("https://exemple.fr")).toBe(true);
    expect(urlValide("javascript:alert(1)")).toBe(false);
    expect(urlValide("pas une adresse")).toBe(false);
  });

  it("relier_fiches : fiche_1 < fiche_2, quel que soit l'ordre", () => {
    expect(ordreLien(9, 4)).toEqual({ fiche_1: 4, fiche_2: 9 });
    expect(ordreLien(4, 9)).toEqual({ fiche_1: 4, fiche_2: 9 });
  });

  it("connexion : refuse toute clé secrète (elle contournerait la RLS)", () => {
    expect(cleAutorisee("sb_publishable_abc123")).toBe(true);
    expect(cleAutorisee("sb_secret_abc123")).toBe(false);
    expect(cleAutorisee("")).toBe(false);
    const jeton = (role: string) => `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify({ role })).toString("base64url")}.signature`;
    expect(cleAutorisee(jeton("anon"))).toBe(true);
    expect(cleAutorisee(jeton("service_role"))).toBe(false);
  });
});
