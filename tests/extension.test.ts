import { describe, it, expect } from "vitest";
import { cheminDeRetour, lireFicheExtension, MESSAGE_FICHE } from "@/lib/extension";
import { LIMITES } from "@/lib/fiches-regles";

describe("8. Extension Chrome : retour après la connexion", () => {
  it("accepte un chemin interne à PowerBrain", () => {
    expect(cheminDeRetour("/fiches/nouvelle?depuis=extension")).toBe("/fiches/nouvelle?depuis=extension");
    expect(cheminDeRetour("/fiches")).toBe("/fiches");
  });
  it("refuse tout ce qui mène à un autre site (redirection ouverte)", () => {
    for (const v of ["https://pirate.example", "//pirate.example", "/\\pirate.example", "pirate.example", "javascript:alert(1)", "/fiches\nSet-Cookie: x", "", null, 42]) {
      expect(cheminDeRetour(v)).toBeNull();
    }
    expect(cheminDeRetour("/" + "a".repeat(400))).toBeNull();
  });
});

describe("8. Extension Chrome : lecture de la fiche envoyée", () => {
  const message = (fiche: unknown) => ({ type: MESSAGE_FICHE, fiche });

  it("garde le titre, le contenu, l'url_source et l'avertissement", () => {
    expect(
      lireFicheExtension(message({ titre: " Ma vidéo ", contenu: "Transcription…", urlSource: "https://www.youtube.com/watch?v=abc", avertissement: null })),
    ).toEqual({ titre: "Ma vidéo", contenu: "Transcription…", urlSource: "https://www.youtube.com/watch?v=abc", avertissement: null });
  });

  it("ignore tout ce qui n'est pas une fiche de l'extension", () => {
    expect(lireFicheExtension(null)).toBeNull();
    expect(lireFicheExtension("texte")).toBeNull();
    expect(lireFicheExtension({ type: "autre", fiche: { titre: "x" } })).toBeNull();
    expect(lireFicheExtension(message(null))).toBeNull();
    expect(lireFicheExtension(message({ titre: "", contenu: "", urlSource: "" }))).toBeNull();
  });

  it("ne garde une url_source qu'en http(s)", () => {
    expect(lireFicheExtension(message({ titre: "a", urlSource: "javascript:alert(1)" }))!.urlSource).toBe("");
    expect(lireFicheExtension(message({ titre: "a", urlSource: "pas une adresse" }))!.urlSource).toBe("");
  });

  it("coupe aux limites de saisie, et seulement du texte", () => {
    const f = lireFicheExtension(message({ titre: "t".repeat(500), contenu: "c".repeat(LIMITES.contenu + 50), urlSource: 12, autre: "ignoré" }))!;
    expect(f.titre).toHaveLength(LIMITES.titre);
    expect(f.contenu).toHaveLength(LIMITES.contenu);
    expect(f.urlSource).toBe("");
    expect(Object.keys(f).sort()).toEqual(["avertissement", "contenu", "titre", "urlSource"]);
  });
});
