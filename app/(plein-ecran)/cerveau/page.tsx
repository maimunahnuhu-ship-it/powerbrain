import type { Metadata } from "next";
import { exigerMembre } from "@/lib/auth";
import { donneesCerveau } from "@/lib/cerveau";
import { CerveauPleinEcran } from "@/components/cerveau/plein-ecran";

export const metadata: Metadata = { title: "Cerveau" };

/** E5 Cerveau plein écran. « ?focus=id » (bouton « Voir dans le cerveau ») centre le cerveau sur ce neurone. */
export default async function PageCerveau({ searchParams }: PageProps<"/cerveau">) {
  const profil = await exigerMembre();
  const sp = await searchParams;
  const donnees = await donneesCerveau(profil);
  const focus = Number(Array.isArray(sp.focus) ? sp.focus[0] : sp.focus);
  return <CerveauPleinEcran donnees={donnees} focus={donnees.fiches.some((f) => f.id === focus) ? focus : null} />;
}
