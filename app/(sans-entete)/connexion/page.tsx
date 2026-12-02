import type { Metadata } from "next";
import { Suspense } from "react";
import { FormulaireConnexion, FormulaireConnexionAvecRetour } from "./formulaire";

export const metadata: Metadata = { title: "Connexion" };

/**
 * E1 Connexion (docs/ecrans.md). « ?suivant=… » : la page où revenir après la connexion (chemin interne).
 * L'adresse n'est lue que dans la partie sous <Suspense> : le reste de la page est préparé au build
 * (Cache Components) ; en attendant, le même formulaire s'affiche, sans « suivant ».
 */
export default function PageConnexion({ searchParams }: PageProps<"/connexion">) {
  return (
    <Suspense fallback={<FormulaireConnexion />}>
      <FormulaireConnexionAvecRetour searchParams={searchParams} />
    </Suspense>
  );
}
