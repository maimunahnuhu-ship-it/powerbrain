import type { Metadata } from "next";
import { exigerAdmin } from "@/lib/auth";
import { equipesAvecCompteurs } from "@/lib/admin";
import { GestionEquipes } from "./gestion";

export const metadata: Metadata = { title: "Équipes" };

/** E11 Équipes (admin seulement : un membre est renvoyé vers le Dashboard). */
export default async function PageEquipes() {
  const profil = await exigerAdmin();
  const equipes = await equipesAvecCompteurs(profil);
  return (
    <main className="page stack" aria-labelledby="titre">
      <div className="stack-sm" style={{ gap: 4 }}>
        <span className="eyebrow">Administration</span>
        <h1 className="page-title" id="titre">
          Équipes
        </h1>
      </div>
      <GestionEquipes equipes={equipes} />
    </main>
  );
}
