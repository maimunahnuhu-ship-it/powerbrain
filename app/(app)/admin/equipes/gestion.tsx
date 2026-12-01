"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { creerEquipe, renommerEquipe, supprimerEquipe, type Resultat } from "@/app/actions/admin";
import { Fenetre } from "@/components/fenetre";
import { Message } from "@/components/message";
import { PointEquipe } from "@/components/fiches/pastilles";
import { ZONES } from "@/lib/fiches-regles";
import { zoneEquipe } from "@/lib/cerveau-regles";
import type { EquipeAdmin } from "@/lib/admin";

const pluriel = (n: number, un: string, plusieurs: string) => `${n} ${n > 1 ? plusieurs : un}`;

/** E11 Équipes : créer, renommer, supprimer (règles appliquées par la base, migration 0006). */
export function GestionEquipes({ equipes }: { equipes: EquipeAdmin[] }) {
  const [enCours, demarrer] = useTransition();
  const [nom, setNom] = useState("");
  const [erreurCreation, setErreurCreation] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [aRenommer, setARenommer] = useState<EquipeAdmin | null>(null);
  const [nouveauNom, setNouveauNom] = useState("");
  const [aSupprimer, setASupprimer] = useState<EquipeAdmin | null>(null);
  const [erreurFenetre, setErreurFenetre] = useState<Resultat | null>(null);

  // Combien d'équipes par lobe (zone = id modulo 8) : deux équipes dans le même lobe le partagent avant / arrière.
  const parZone: Record<number, number> = {};
  for (const e of equipes) parZone[zoneEquipe(e.id)] = (parZone[zoneEquipe(e.id)] ?? 0) + 1;

  const creer = () => {
    setMessage(null);
    if (!nom.trim()) return setErreurCreation("Le nom de l'équipe est obligatoire.");
    demarrer(async () => {
      const r = await creerEquipe(nom);
      if (r.erreur) setErreurCreation(r.erreur);
      else {
        setErreurCreation(null);
        setNom("");
        setMessage(r.ok ?? null);
      }
    });
  };
  const fermer = () => {
    if (enCours) return;
    setARenommer(null);
    setASupprimer(null);
    setErreurFenetre(null);
  };
  // Vérifications faites avant d'ouvrir la confirmation (la base les refait de toute façon).
  const demanderSuppression = (e: EquipeAdmin) => {
    setMessage(null);
    setASupprimer(e);
    if (equipes.length <= 1) setErreurFenetre({ erreur: `« ${e.nom} » est la dernière équipe de l'organisation : elle ne peut pas être supprimée.` });
    else if (e.fiches || e.membres)
      setErreurFenetre({
        erreur: `L'équipe « ${e.nom} » contient encore ${pluriel(e.fiches, "fiche", "fiches")} et ${pluriel(e.membres, "membre", "membres")}.`,
        details: { fiches: e.fiches, membres: e.membres },
      });
    else setErreurFenetre(null);
  };
  const refusSuppression = Boolean(erreurFenetre?.erreur);

  return (
    <>
      {message && (
        <div aria-live="polite">
          <Message type="success">{message}</Message>
        </div>
      )}

      <form
        className="panel stack-sm"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          creer();
        }}
      >
        <div className="row" style={{ alignItems: "flex-end" }}>
          <div className={`field${erreurCreation ? " has-error" : ""}`} style={{ flex: "1 1 280px" }}>
            <label htmlFor="nom-equipe">Nouvelle équipe</label>
            <input
              className="input"
              id="nom-equipe"
              placeholder="Ex. : Support client"
              autoComplete="off"
              maxLength={60}
              value={nom}
              onChange={(e) => setNom(e.target.value)}
              aria-invalid={!!erreurCreation}
              aria-describedby={erreurCreation ? "nom-equipe-err" : undefined}
            />
            <span className="field-error" id="nom-equipe-err" role="alert">
              ! {erreurCreation}
            </span>
          </div>
          <button className="btn btn-primary" type="submit" disabled={enCours}>
            {enCours && !aRenommer && !aSupprimer ? "Création…" : "Créer l'équipe"}
          </button>
        </div>
        <span className="help">Chaque équipe occupe un lobe du cerveau, calculé à partir de son numéro (numéro modulo 8).</span>
      </form>

      <div className="panel table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th scope="col">Équipe</th>
              <th scope="col">Lobe du cerveau</th>
              <th scope="col">Fiches</th>
              <th scope="col">Membres</th>
              <th scope="col">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {equipes.map((e) => (
              <tr key={e.id}>
                <td>
                  <Link href={`/fiches?equipe=${e.id}`} className="lien-equipe" title={`Voir les fiches de ${e.nom}`}>
                    <PointEquipe idEquipe={e.id} />
                    {e.nom}
                  </Link>
                </td>
                <td className="muted">
                  {ZONES[zoneEquipe(e.id)]}
                  {parZone[zoneEquipe(e.id)] > 1 && (
                    <>
                      {" "}
                      <span className="badge badge-membre" title="Deux équipes dans ce lobe : partage avant / arrière">
                        partagé
                      </span>
                    </>
                  )}
                </td>
                <td className="mono">{e.fiches}</td>
                <td className="mono">{e.membres}</td>
                <td className="cellule-actions">
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => {
                      setMessage(null);
                      setARenommer(e);
                      setNouveauNom(e.nom);
                      setErreurFenetre(null);
                    }}
                  >
                    Renommer
                  </button>
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => demanderSuppression(e)}>
                    Supprimer
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {aRenommer && (
        <Fenetre
          titre="Renommer l'équipe"
          onFermer={fermer}
          actions={
            <>
              <button type="button" className="btn btn-ghost" onClick={fermer} disabled={enCours}>
                Annuler
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={enCours}
                onClick={() =>
                  demarrer(async () => {
                    if (!nouveauNom.trim()) return setErreurFenetre({ erreur: "Le nom de l'équipe est obligatoire." });
                    const r = await renommerEquipe(aRenommer.id, nouveauNom);
                    if (r.erreur) setErreurFenetre(r);
                    else {
                      setARenommer(null);
                      setErreurFenetre(null);
                      setMessage(r.ok ?? null);
                    }
                  })
                }
              >
                {enCours ? "Enregistrement…" : "Renommer"}
              </button>
            </>
          }
        >
          <div className={`field${erreurFenetre?.erreur ? " has-error" : ""}`}>
            <label htmlFor="nouveau-nom">Nouveau nom</label>
            <input
              className="input"
              id="nouveau-nom"
              maxLength={60}
              value={nouveauNom}
              onChange={(e) => setNouveauNom(e.target.value)}
              aria-invalid={!!erreurFenetre?.erreur}
            />
            <span className="field-error" role="alert">
              ! {erreurFenetre?.erreur}
            </span>
          </div>
        </Fenetre>
      )}

      {aSupprimer && (
        <Fenetre
          titre={refusSuppression ? "Suppression impossible" : "Supprimer l'équipe ?"}
          danger
          onFermer={fermer}
          actions={
            refusSuppression ? (
              <button type="button" className="btn btn-ghost" onClick={fermer}>
                Compris
              </button>
            ) : (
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
                      const r = await supprimerEquipe(aSupprimer.id, aSupprimer.nom);
                      if (r.erreur) setErreurFenetre(r);
                      else {
                        setASupprimer(null);
                        setMessage(r.ok ?? null);
                      }
                    })
                  }
                >
                  {enCours ? "Suppression…" : "Supprimer l'équipe"}
                </button>
              </>
            )
          }
        >
          {refusSuppression ? (
            <div className="stack-sm">
              <Message type="error">{erreurFenetre?.erreur}</Message>
              {erreurFenetre?.details && (
                <ul className="muted stack-sm" style={{ margin: 0, paddingLeft: 18, listStyle: "disc" }}>
                  {erreurFenetre.details.fiches > 0 && (
                    <li>
                      Pour garder des fiches : duplique-les vers une autre équipe (bouton « Dupliquer » sur chaque fiche), puis
                      supprime les originales. <Link href={`/fiches?equipe=${aSupprimer.id}`}>Voir les fiches</Link>
                    </li>
                  )}
                  {erreurFenetre.details.membres > 0 && (
                    <li>
                      Pour les membres : change leur équipe ou retire-les de l&apos;organisation.{" "}
                      <Link href="/admin/membres">Ouvrir Membres</Link>
                    </li>
                  )}
                </ul>
              )}
            </div>
          ) : (
            <p className="muted" style={{ margin: 0 }}>
              L&apos;équipe « {aSupprimer.nom} » est vide (aucune fiche, aucun membre). Elle sera supprimée définitivement.
            </p>
          )}
        </Fenetre>
      )}
    </>
  );
}
