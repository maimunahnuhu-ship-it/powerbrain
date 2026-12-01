"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { dupliquerFiche, supprimerFiche } from "@/app/actions/fiches";
import { Fenetre } from "@/components/fenetre";
import { Message } from "@/components/message";

type Cible = { id: number; nom: string; titreCopie: string };

/**
 * Boutons d'une fiche : Modifier, Dupliquer (admin), Supprimer (auteur et admin).
 * Les boutons interdits ne sont pas affichés ; le serveur revérifie de toute façon chaque action.
 */
export function ActionsFiche({
  id,
  titre,
  liens,
  modifiable,
  supprimable,
  cibles,
}: {
  id: number;
  titre: string;
  liens: number;
  modifiable: boolean;
  supprimable: boolean;
  cibles: Cible[];
}) {
  const [fenetre, setFenetre] = useState<"supprimer" | "dupliquer" | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [cible, setCible] = useState(cibles[0]?.id ?? 0);
  const [copie, setCopie] = useState<{ id: number; titre: string; equipe: string } | null>(null);
  const [enCours, demarrer] = useTransition();
  const fermer = () => {
    if (!enCours) {
      setFenetre(null);
      setErreur(null);
    }
  };
  const choisie = cibles.find((c) => c.id === cible);

  return (
    <>
      <div className="fiche-actions">
        {modifiable && (
          <Link className="btn btn-ghost btn-sm" href={`/fiches/${id}/modifier`}>
            Modifier
          </Link>
        )}
        <Link className="btn btn-ghost btn-sm" href={`/cerveau?focus=${id}`}>
          Voir dans le cerveau
        </Link>
        {cibles.length > 0 && (
          <button type="button" className="btn btn-violet btn-sm" onClick={() => { setCopie(null); setFenetre("dupliquer"); }}>
            Dupliquer vers une autre équipe
          </button>
        )}
        {supprimable && (
          <button type="button" className="btn btn-danger btn-sm" onClick={() => setFenetre("supprimer")}>
            Supprimer
          </button>
        )}
      </div>

      {fenetre === "supprimer" && (
        <Fenetre
          titre="Supprimer cette fiche ?"
          danger
          onFermer={fermer}
          actions={
            <>
              <button type="button" className="btn btn-ghost" onClick={fermer} disabled={enCours}>
                Annuler
              </button>
              <button
                type="button"
                className="btn btn-danger-solid"
                disabled={enCours}
                onClick={() =>
                  demarrer(async () => {
                    const r = await supprimerFiche(id); // en cas de succès, le serveur renvoie vers le Dashboard
                    if (r?.erreur) setErreur(r.erreur);
                  })
                }
              >
                {enCours ? "Suppression…" : "Supprimer définitivement"}
              </button>
            </>
          }
        >
          <div className="stack-sm">
            <p style={{ margin: 0 }}>
              « <strong>{titre}</strong> » sera supprimée
              {liens > 0 && (
                <>
                  , avec {liens > 1 ? "ses" : "son"} <strong>{liens > 1 ? `${liens} liens` : "lien"}</strong>
                </>
              )}
              .
            </p>
            <Message type="error">Cette action est définitive.</Message>
            {erreur && <Message type="error">{erreur}</Message>}
          </div>
        </Fenetre>
      )}

      {fenetre === "dupliquer" && (
        <Fenetre
          titre="Dupliquer vers une autre équipe"
          onFermer={fermer}
          actions={
            copie ? (
              <>
                <button type="button" className="btn btn-ghost" onClick={fermer}>
                  Fermer
                </button>
                <Link className="btn btn-primary" href={`/fiches/${copie.id}`}>
                  Ouvrir la nouvelle fiche
                </Link>
              </>
            ) : (
              <>
                <button type="button" className="btn btn-ghost" onClick={fermer} disabled={enCours}>
                  Annuler
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={enCours || !choisie}
                  onClick={() =>
                    demarrer(async () => {
                      const r = await dupliquerFiche(id, cible);
                      if (r.erreur) setErreur(r.erreur);
                      else if (r.nouvelle) {
                        setErreur(null);
                        setCopie(r.nouvelle);
                      }
                    })
                  }
                >
                  {enCours ? "Duplication…" : "Dupliquer"}
                </button>
              </>
            )
          }
        >
          {copie ? (
            <Message type="success">
              Fiche dupliquée dans l&apos;équipe {copie.equipe} : « {copie.titre} ».
            </Message>
          ) : (
            <div className="stack-sm">
              <p className="muted" style={{ margin: 0 }}>
                Une nouvelle fiche indépendante est créée dans l&apos;équipe choisie, avec le même titre, contenu, tags, source
                et url_source. <strong>Ses liens ne sont pas copiés.</strong>
              </p>
              <div className="field">
                <label htmlFor="dup-equipe">Équipe de destination</label>
                <select className="select" id="dup-equipe" value={cible} onChange={(e) => setCible(Number(e.target.value))}>
                  {cibles.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nom}
                    </option>
                  ))}
                </select>
              </div>
              {choisie && (
                <Message type="info">
                  Titre de la nouvelle fiche : <strong>« {choisie.titreCopie} »</strong>
                  {choisie.titreCopie !== titre && ` (ce titre existe déjà dans l'équipe ${choisie.nom})`}
                </Message>
              )}
              {erreur && <Message type="error">{erreur}</Message>}
            </div>
          )}
        </Fenetre>
      )}
    </>
  );
}
