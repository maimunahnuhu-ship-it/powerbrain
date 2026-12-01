import type { Metadata } from "next";
import { exigerAdmin } from "@/lib/auth";
import { membresOrganisation } from "@/lib/admin";
import { equipesOrganisation } from "@/lib/fiches";
import { GestionMembres } from "./gestion";

export const metadata: Metadata = { title: "Membres" };

/** E12 Membres (admin seulement : un membre est renvoyé vers le Dashboard). */
export default async function PageMembres() {
  const profil = await exigerAdmin();
  const [membres, equipes] = await Promise.all([membresOrganisation(profil), equipesOrganisation(profil.idOrganisation!)]);
  return (
    <main className="page stack" aria-labelledby="titre">
      <div className="stack-sm" style={{ gap: 4 }}>
        <span className="eyebrow">Administration</span>
        <h1 className="page-title" id="titre">
          Membres
        </h1>
      </div>
      <GestionMembres membres={membres} equipes={equipes} moi={profil.id} />
    </main>
  );
}
