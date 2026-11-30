import type { Metadata } from "next";
import { FormulaireInscription } from "./formulaire";

export const metadata: Metadata = { title: "Créer un compte" };

/** E2 Inscription (docs/ecrans.md). */
export default function PageInscription() {
  return <FormulaireInscription />;
}
