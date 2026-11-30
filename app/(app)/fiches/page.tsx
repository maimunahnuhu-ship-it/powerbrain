import type { Metadata } from "next";
import { exigerMembre } from "@/lib/auth";
import { Bientot } from "@/components/bientot";

export const metadata: Metadata = { title: "Fiches" };

/** Écran prévu dans un prochain lot (docs/ecrans.md) : page d'attente pour l'instant. */
export default async function PageFiches() {
  await exigerMembre();
  return <Bientot titre="Fiches" description="La liste des fiches, la recherche et les filtres seront ici." />;
}
