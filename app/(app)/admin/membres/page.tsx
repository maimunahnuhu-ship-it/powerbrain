import type { Metadata } from "next";
import { exigerAdmin } from "@/lib/auth";
import { Bientot } from "@/components/bientot";

export const metadata: Metadata = { title: "Membres" };

/** Écran prévu dans un prochain lot (docs/ecrans.md) : page d'attente pour l'instant. */
export default async function PageMembres() {
  await exigerAdmin();
  return <Bientot titre="Membres" description="Tu pourras ajouter des personnes, choisir leur équipe et leur rôle." />;
}
