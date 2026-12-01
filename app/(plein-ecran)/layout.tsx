import { Suspense } from "react";
import { exigerMembre } from "@/lib/auth";

/**
 * Écran plein écran (cerveau) : sans en-tête, mais réservé comme les autres aux personnes connectées
 * et membres d'une organisation. La session est lue au moment de la requête, derrière un <Suspense>.
 */
export default function LayoutPleinEcran({ children }: LayoutProps<"/">) {
  return (
    <Suspense fallback={<main className="plein-ecran" aria-busy="true" />}>
      <Garde>{children}</Garde>
    </Suspense>
  );
}

async function Garde({ children }: { children: React.ReactNode }) {
  await exigerMembre();
  return <>{children}</>;
}
