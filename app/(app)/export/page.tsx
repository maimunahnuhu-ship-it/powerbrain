import type { Metadata } from "next";
import { exigerMembre } from "@/lib/auth";
import { Bientot } from "@/components/bientot";

export const metadata: Metadata = { title: "Exporter" };

/** Écran prévu dans un prochain lot (docs/ecrans.md) : page d'attente pour l'instant. */
export default async function PageExport() {
  await exigerMembre();
  return <Bientot titre="Exporter" description="Tu pourras télécharger le cerveau en fichiers Markdown, prêts pour n'importe quelle IA." />;
}
