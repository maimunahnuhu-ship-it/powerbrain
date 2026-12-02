import type { Metadata } from "next";
import { exigerMembre } from "@/lib/auth";
import { equipesOrganisation, fichesVisibles } from "@/lib/fiches";
import { creerFiche } from "@/app/actions/fiches";
import { FormulaireFiche } from "@/components/fiches/formulaire-fiche";

export const metadata: Metadata = { title: "Nouvelle fiche" };

/**
 * E7 Nouvelle fiche (docs/ecrans.md). « ?dicter=1 » (bouton Dicter de l'en-tête) lance la dictée.
 * « ?depuis=extension » : le formulaire attend le contenu envoyé par l'extension Chrome (extension/README.md).
 */
export default async function PageNouvelleFiche({ searchParams }: PageProps<"/fiches/nouvelle">) {
  const profil = await exigerMembre();
  const sp = await searchParams;
  const admin = profil.role === "admin";
  const [toutes, { fiches }] = await Promise.all([equipesOrganisation(profil.idOrganisation!), fichesVisibles(profil)]);
  const equipes = admin ? toutes : toutes.filter((e) => e.id === profil.idEquipe);
  const tagsConnus = [...new Set(fiches.flatMap((f) => f.tags))].sort((a, b) => a.localeCompare(b, "fr"));

  return (
    <main className="stack" aria-labelledby="titre-page">
      <div className="stack-sm" style={{ gap: 4 }}>
        <span className="eyebrow">Nouveau neurone</span>
        <h1 className="page-title" id="titre-page">
          Nouvelle fiche
        </h1>
        <p className="muted" style={{ margin: 0 }}>
          Une idée par fiche. Écris-la, dicte-la ou colle un texte (conversation avec l&apos;IA, transcription de vidéo).
        </p>
      </div>
      {!profil.idEquipe && !admin ? (
        <div className="alert alert-error">
          <span className="ico">!</span>
          <span>Tu n&apos;as pas encore d&apos;équipe : demande à un admin de t&apos;en attribuer une.</span>
        </div>
      ) : (
        <FormulaireFiche
          action={creerFiche}
          creation
          admin={admin}
          equipes={equipes}
          idEquipe={profil.idEquipe ?? equipes[0]?.id ?? 0}
          tagsConnus={tagsConnus}
          autoDicter={sp.dicter === "1"}
          depuisExtension={sp.depuis === "extension"}
          annulerHref="/fiches"
        />
      )}
    </main>
  );
}
