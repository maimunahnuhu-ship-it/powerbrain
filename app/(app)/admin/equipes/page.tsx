import type { Metadata } from "next";
import { exigerAdmin } from "@/lib/auth";
import { Bientot } from "@/components/bientot";

export const metadata: Metadata = { title: "Équipes" };

/** Écran prévu dans un prochain lot (docs/ecrans.md) : page d'attente pour l'instant. */
export default async function PageEquipes() {
  await exigerAdmin();
  return <Bientot titre="Équipes" description="Tu pourras créer, renommer et supprimer les équipes de l'organisation." />;
}
