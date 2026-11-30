import type { Metadata } from "next";
import { exigerMembre } from "@/lib/auth";
import { Bientot } from "@/components/bientot";

export const metadata: Metadata = { title: "Nouvelle fiche" };

/** Écran prévu dans un prochain lot (docs/ecrans.md) : page d'attente pour l'instant. */
export default async function PageNouvelleFiche() {
  await exigerMembre();
  return <Bientot titre="Nouvelle fiche" description="Tu pourras écrire, dicter ou coller une idée pour créer une fiche." />;
}
