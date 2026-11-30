import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { lireProfil } from "@/lib/auth";
import { FormulaireBienvenue } from "./formulaire";

export const metadata: Metadata = { title: "Bienvenue" };

/** E3 Bienvenue : pour une personne connectée qui n'a pas encore d'organisation (docs/ecrans.md). */
export default function PageBienvenue() {
  return (
    <Suspense fallback={<div className="panel" aria-busy="true" style={{ minHeight: 320 }} />}>
      <Bienvenue />
    </Suspense>
  );
}

async function Bienvenue() {
  const profil = await lireProfil();
  if (!profil) redirect("/connexion");
  if (profil.idOrganisation) redirect("/dashboard");
  return <FormulaireBienvenue prenom={profil.firstname} email={profil.email} />;
}
