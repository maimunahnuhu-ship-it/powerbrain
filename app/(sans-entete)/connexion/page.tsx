import type { Metadata } from "next";
import { FormulaireConnexion } from "./formulaire";

export const metadata: Metadata = { title: "Connexion" };

/** E1 Connexion (docs/ecrans.md). « ?suivant=… » : la page où revenir après la connexion (chemin interne). */
export default async function PageConnexion({ searchParams }: PageProps<"/connexion">) {
  const sp = await searchParams;
  const suivant = typeof sp.suivant === "string" ? sp.suivant : "";
  return <FormulaireConnexion suivant={suivant} />;
}
