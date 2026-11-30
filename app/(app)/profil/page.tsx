import type { Metadata } from "next";
import { exigerMembre } from "@/lib/auth";
import { FormulaireProfil } from "./formulaire";

export const metadata: Metadata = { title: "Mon profil" };

/** E13 Mon profil (docs/ecrans.md) : prénom et nom modifiables ; e-mail, équipe et rôle en lecture seule. */
export default async function PageProfil() {
  const profil = await exigerMembre();
  return (
    <main className="page-narrow stack" aria-labelledby="titre">
      <div className="stack-sm" style={{ gap: 4 }}>
        <span className="eyebrow">Compte</span>
        <h1 className="page-title" id="titre">
          Mon profil
        </h1>
      </div>
      <FormulaireProfil
        firstname={profil.firstname ?? ""}
        lastname={profil.lastname ?? ""}
        email={profil.email}
        equipe={profil.equipe ?? "Aucune équipe"}
        role={profil.role}
      />
    </main>
  );
}
