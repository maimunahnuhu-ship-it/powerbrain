import type { Metadata } from "next";
import { exigerMembre } from "@/lib/auth";
import { equipesOrganisation, ficheVisible, fichesVisibles, peutModifier } from "@/lib/fiches";
import { modifierFiche } from "@/app/actions/fiches";
import { FormulaireFiche } from "@/components/fiches/formulaire-fiche";
import { FicheIntrouvable } from "@/components/fiches/introuvable";

export const metadata: Metadata = { title: "Modifier une fiche" };

/** E9 Modifier une fiche : membres de l'équipe de la fiche et admin. L'équipe ne change jamais. */
export default async function PageModifierFiche({ params }: PageProps<"/fiches/[id]/modifier">) {
  const profil = await exigerMembre();
  const { id } = await params;
  const fiche = await ficheVisible(profil, Number(id));
  const equipes = await equipesOrganisation(profil.idOrganisation!);
  if (!fiche || !peutModifier(profil, fiche, equipes)) return <FicheIntrouvable modifier />;

  const { fiches } = await fichesVisibles(profil);
  const tagsConnus = [...new Set(fiches.flatMap((f) => f.tags))].sort((a, b) => a.localeCompare(b, "fr"));

  return (
    <main className="stack" aria-labelledby="titre-page">
      <div className="stack-sm" style={{ gap: 4 }}>
        <span className="eyebrow">Modifier</span>
        <h1 className="page-title" id="titre-page" style={{ overflowWrap: "anywhere" }}>
          {fiche.titre}
        </h1>
      </div>
      <FormulaireFiche
        action={modifierFiche.bind(null, fiche.id)}
        creation={false}
        admin={profil.role === "admin"}
        equipes={equipes}
        idEquipe={fiche.idEquipe}
        tagsConnus={tagsConnus}
        initial={{
          titre: fiche.titre,
          contenu: fiche.contenu,
          tags: fiche.tags,
          urlSource: fiche.urlSource ?? "",
          source: fiche.source,
        }}
        annulerHref={`/fiches/${fiche.id}`}
      />
    </main>
  );
}
