import type { Metadata } from "next";
import { exigerMembre } from "@/lib/auth";
import {
  equipesOrganisation,
  ficheVisible,
  fichesVisibles,
  nomAuteur,
  peutDupliquer,
  peutModifier,
  peutSupprimer,
} from "@/lib/fiches";
import { couleurEquipe, nombreMots, suggestions, titreDeCopie } from "@/lib/fiches-regles";
import { BadgeSource, PastilleTag, dateFr } from "@/components/fiches/pastilles";
import { FicheIntrouvable } from "@/components/fiches/introuvable";
import { ActionsFiche } from "./actions-fiche";
import { LiensFiche } from "./liens-fiche";

export const metadata: Metadata = { title: "Fiche" };

/** E8 Fiche : le détail, les connexions (fiches reliées) et les suggestions de liens. */
export default async function PageFiche({ params }: PageProps<"/fiches/[id]">) {
  const profil = await exigerMembre();
  const { id } = await params;
  const fiche = await ficheVisible(profil, Number(id));
  if (!fiche) return <FicheIntrouvable />;

  const [equipes, auteur, { fiches, liens: tousLesLiens, nbLiens }] = await Promise.all([
    equipesOrganisation(profil.idOrganisation!),
    nomAuteur(fiche.idAuteur),
    fichesVisibles(profil),
  ]);
  const equipe = equipes.find((e) => e.id === fiche.idEquipe);
  const couleur = couleurEquipe(fiche.idEquipe);
  const modifiable = peutModifier(profil, fiche, equipes);
  const supprimable = peutSupprimer(profil, fiche, equipes);
  const liens = nbLiens[fiche.id] ?? 0;

  // Lot 3 : fiches reliées, fiches qu'on peut encore relier, suggestions (même équipe seulement).
  const idsRelies = new Set(
    tousLesLiens.filter(([a, b]) => a === fiche.id || b === fiche.id).map(([a, b]) => (a === fiche.id ? b : a)),
  );
  const memeEquipe = fiches.filter((f) => f.idEquipe === fiche.idEquipe && f.id !== fiche.id);
  const parTitre = (x: { titre: string }, y: { titre: string }) => x.titre.localeCompare(y.titre, "fr");
  const reliees = memeEquipe.filter((f) => idsRelies.has(f.id)).map((f) => ({ id: f.id, titre: f.titre })).sort(parTitre);
  const candidates = memeEquipe.filter((f) => !idsRelies.has(f.id)).map((f) => ({ id: f.id, titre: f.titre })).sort(parTitre);
  const suggerees = suggestions(fiche, memeEquipe, idsRelies).map((s) => ({
    fiche: { id: s.fiche.id, titre: s.fiche.titre },
    raisons: s.raisons,
  }));

  // Pour la fenêtre de duplication (admin) : le titre qu'aura la copie dans chaque autre équipe.
  const cibles = peutDupliquer(profil)
    ? equipes
        .filter((e) => e.id !== fiche.idEquipe)
        .map((e) => ({
          id: e.id,
          nom: e.nom,
          titreCopie: titreDeCopie(
            fiche.titre,
            fiches.filter((f) => f.idEquipe === e.id).map((f) => f.titre),
          ),
        }))
    : [];

  return (
    <main className="stack" aria-labelledby="titre">
      <article className="panel stack" style={{ borderTopColor: couleur }}>
        <div className="row-between" style={{ alignItems: "flex-start" }}>
          <div className="stack-sm" style={{ gap: 6, minWidth: 0 }}>
            <span className="eyebrow" style={{ color: couleur }}>
              Neurone · {equipe?.nom}
            </span>
            <h1 id="titre" className="fiche-titre">
              {fiche.titre}
            </h1>
          </div>
          <ActionsFiche
            id={fiche.id}
            titre={fiche.titre}
            liens={liens}
            modifiable={modifiable}
            supprimable={supprimable}
            cibles={cibles}
          />
        </div>

        <div className="row" style={{ gap: 6 }}>
          {fiche.tags.length ? fiche.tags.map((t) => <PastilleTag key={t} nom={t} />) : <span className="tag">Sans tag</span>}
          <BadgeSource source={fiche.source} />
        </div>

        {fiche.contenu ? <p className="fiche-contenu">{fiche.contenu}</p> : <p className="muted" style={{ margin: 0 }}>Pas de contenu.</p>}

        {fiche.urlSource && (
          <div className="row" style={{ gap: 8 }}>
            <span className="help">url_source</span>
            <a href={fiche.urlSource} target="_blank" rel="noopener noreferrer" style={{ overflowWrap: "anywhere" }}>
              {fiche.urlSource} ↗<span className="sr-only"> (s&apos;ouvre dans un nouvel onglet)</span>
            </a>
          </div>
        )}

        <div className="row help" style={{ gap: 16 }}>
          <span>Par {auteur}</span>
          <span>Équipe {equipe?.nom}</span>
          <span>Créée le {dateFr(fiche.createdAt)}</span>
          <span>{nombreMots(fiche.contenu).toLocaleString("fr-FR")} mots</span>
        </div>

        {!supprimable && (
          <p className="help" style={{ margin: 0 }}>
            Seul l&apos;auteur de la fiche ({auteur}) ou un admin peut la supprimer.
          </p>
        )}
      </article>

      <LiensFiche
        idFiche={fiche.id}
        nomEquipe={equipe?.nom ?? ""}
        couleurSynapse={couleurEquipe(fiche.idEquipe ^ 1)}
        modifiable={modifiable}
        reliees={reliees}
        candidates={candidates}
        suggestions={suggerees}
      />
    </main>
  );
}
