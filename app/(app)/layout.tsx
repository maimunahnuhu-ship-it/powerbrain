import { Suspense } from "react";
import { exigerMembre } from "@/lib/auth";
import { initiales, nomAffiche } from "@/lib/personne";
import { EnTete } from "@/components/en-tete";
import { Notification } from "@/components/notification";

/**
 * Écrans de l'application (avec en-tête). Réservés aux personnes connectées ET membres d'une organisation :
 * sinon, redirection vers /connexion ou /bienvenue (lib/auth.ts).
 * La session est lue au moment de la requête : elle est donc derrière un <Suspense> (Cache Components).
 */
export default function LayoutApplication({ children }: LayoutProps<"/">) {
  return (
    <Suspense fallback={<ChargementApplication />}>
      <Cadre>{children}</Cadre>
    </Suspense>
  );
}

async function Cadre({ children }: { children: React.ReactNode }) {
  const profil = await exigerMembre();
  return (
    <>
      <EnTete
        personne={{
          nom: nomAffiche(profil),
          email: profil.email,
          initiales: initiales(profil),
          role: profil.role,
          organisation: profil.organisation ?? "",
        }}
      />
      {children}
      <Notification />
    </>
  );
}

function ChargementApplication() {
  return (
    <>
      <div className="pb-header" style={{ minHeight: 63 }} aria-hidden="true" />
      <main className="page" aria-busy="true">
        <span className="sr-only">Chargement…</span>
      </main>
    </>
  );
}
