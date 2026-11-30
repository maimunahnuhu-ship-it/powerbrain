import type { Metadata } from "next";
import { FormulaireConnexion } from "./formulaire";

export const metadata: Metadata = { title: "Connexion" };

/** E1 Connexion (docs/ecrans.md). */
export default function PageConnexion() {
  return <FormulaireConnexion />;
}
