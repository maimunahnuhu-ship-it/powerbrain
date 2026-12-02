import { describe, it, expect } from "vitest";
import { ficheRessourceProtegee, jetonDe, origineDe } from "@/lib/mcp/connecteur";

const requete = (url: string, entetes: Record<string, string> = {}) => new Request(url, { headers: entetes });

describe("10. Connecteur MCP en ligne", () => {
  it("lit le jeton seulement dans « Authorization: Bearer … »", () => {
    expect(jetonDe(requete("https://x.fr/mcp", { authorization: "Bearer abc.def.ghi" }))).toBe("abc.def.ghi");
    expect(jetonDe(requete("https://x.fr/mcp", { authorization: "bearer abc" }))).toBe("abc");
    expect(jetonDe(requete("https://x.fr/mcp", { authorization: "Basic abc" }))).toBeNull();
    expect(jetonDe(requete("https://x.fr/mcp", { authorization: "Bearer " }))).toBeNull();
    expect(jetonDe(requete("https://x.fr/mcp"))).toBeNull();
  });

  it("connaît son adresse publique derrière Vercel", () => {
    expect(origineDe(requete("http://localhost:3000/mcp"))).toBe("http://localhost:3000");
    expect(origineDe(requete("http://interne:3000/mcp", { "x-forwarded-host": "powerbrain-gamma.vercel.app", "x-forwarded-proto": "https" }))).toBe(
      "https://powerbrain-gamma.vercel.app",
    );
  });

  it("la fiche « ressource protégée » désigne /mcp et Supabase Auth, sans aucun secret", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://exemple.supabase.co";
    const f = ficheRessourceProtegee("https://powerbrain-gamma.vercel.app");
    expect(f.resource).toBe("https://powerbrain-gamma.vercel.app/mcp");
    expect(f.authorization_servers).toEqual(["https://exemple.supabase.co/auth/v1"]);
    expect(JSON.stringify(f)).not.toMatch(/sb_secret|service_role|sb_publishable/);
  });
});
