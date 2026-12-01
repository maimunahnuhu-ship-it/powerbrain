"use client";

import { useState, useTransition } from "react";
import { ajouterMembre, changerEquipeMembre, changerRole, retirerMembre } from "@/app/actions/admin";
import { Fenetre } from "@/components/fenetre";
import { Message } from "@/components/message";
import { initiales, libelleRole, nomAffiche } from "@/lib/personne";
import type { MembreAdmin } from "@/lib/admin";

/**
 * E12 Membres : ajouter par e-mail, changer l'équipe, changer le rôle, retirer.
 * Règles (appliquées par la base, migration 0006) : on ne change pas son propre rôle ;
 * le dernier admin ne peut ni perdre son rôle ni être retiré.
 */
export function GestionMembres({
  membres,
  equipes,
  moi,
}: {
  membres: MembreAdmin[];
  equipes: { id: number; nom: string }[];
  moi: string;
}) {
  const [enCours, demarrer] = useTransition();
  const [message, setMessage] = useState<{ type: "success" | "error"; texte: string } | null>(null);
  const [email, setEmail] = useState("");
  const [equipeAjout, setEquipeAjout] = useState(String(equipes[0]?.id ?? ""));
  const [erreurAjout, setErreurAjout] = useState<string | null>(null);
  const [aRetirer, setARetirer] = useState<MembreAdmin | null>(null);
  const [erreurRetrait, setErreurRetrait] = useState<string | null>(null);
  const admins = membres.filter((m) => m.role === "admin").length;

  const agir = (action: () => Promise<{ erreur?: string; ok?: string }>) => {
    setMessage(null);
    demarrer(async () => {
      const r = await action();
      setMessage(r.erreur ? { type: "error", texte: r.erreur } : { type: "success", texte: r.ok ?? "C'est fait." });
    });
  };

  return (
    <>
      <form
        className="panel stack-sm"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          setMessage(null);
          demarrer(async () => {
            const r = await ajouterMembre(email, Number(equipeAjout));
            if (r.erreur) setErreurAjout(r.erreur);
            else {
              setErreurAjout(null);
              setEmail("");
              setMessage({ type: "success", texte: r.ok ?? "Personne ajoutée." });
            }
          });
        }}
      >
        <span className="block-title">Ajouter une personne</span>
        <div className="row" style={{ alignItems: "flex-end" }}>
          <div className={`field${erreurAjout ? " has-error" : ""}`} style={{ flex: "2 1 260px" }}>
            <label htmlFor="email-ajout">E-mail de la personne</label>
            <input
              className="input"
              id="email-ajout"
              type="email"
              autoComplete="off"
              placeholder="prenom@exemple.fr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={!!erreurAjout}
              aria-describedby="email-ajout-aide"
            />
          </div>
          <div className="field" style={{ flex: "1 1 180px" }}>
            <label htmlFor="equipe-ajout">Équipe</label>
            <select className="select" id="equipe-ajout" value={equipeAjout} onChange={(e) => setEquipeAjout(e.target.value)}>
              {equipes.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.nom}
                </option>
              ))}
            </select>
          </div>
          <button className="btn btn-primary" type="submit" disabled={enCours || !email.trim()}>
            {enCours && email ? "Ajout…" : "Ajouter"}
          </button>
        </div>
        {erreurAjout && <Message type="error">{erreurAjout}</Message>}
        <span className="help" id="email-ajout-aide">
          La personne doit d&apos;abord avoir créé son compte sur PowerBrain. Elle arrive avec le rôle membre.
        </span>
      </form>

      {message && (
        <div aria-live="polite">
          <Message type={message.type}>{message.texte}</Message>
        </div>
      )}

      <div className="panel table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th scope="col">Personne</th>
              <th scope="col">E-mail</th>
              <th scope="col">Équipe</th>
              <th scope="col">Rôle</th>
              <th scope="col">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {membres.map((m) => {
              const nom = nomAffiche(m);
              const estMoi = m.id === moi;
              const dernierAdmin = m.role === "admin" && admins <= 1;
              return (
                <tr key={m.id}>
                  <td>
                    <span className="row" style={{ gap: 10, flexWrap: "nowrap" }}>
                      <span className="avatar" style={{ width: 32, height: 32, fontSize: 11, cursor: "default", flexShrink: 0 }} aria-hidden="true">
                        {initiales(m)}
                      </span>
                      <span style={{ fontWeight: 600 }}>
                        {nom}
                        {estMoi && <span className="help"> (toi)</span>}
                      </span>
                    </span>
                  </td>
                  <td className="muted" style={{ overflowWrap: "anywhere" }}>
                    {m.email}
                  </td>
                  <td>
                    <label className="sr-only" htmlFor={`equipe-${m.id}`}>
                      Équipe de {nom}
                    </label>
                    <select
                      className="select select-compact"
                      id={`equipe-${m.id}`}
                      value={m.idEquipe ?? ""}
                      disabled={enCours}
                      onChange={(e) => agir(() => changerEquipeMembre(m.id, Number(e.target.value), nom))}
                    >
                      {m.idEquipe === null && <option value="">Aucune équipe</option>}
                      {equipes.map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.nom}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <span className={`badge badge-${m.role}`}>{libelleRole(m.role)}</span>
                  </td>
                  <td className="cellule-actions">
                    {estMoi ? (
                      <span className="help">{dernierAdmin ? "Dernier admin" : "Ton propre rôle ne se change pas ici"}</span>
                    ) : m.role === "admin" ? (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        disabled={enCours || dernierAdmin}
                        title={dernierAdmin ? "Nomme d'abord un autre admin" : undefined}
                        onClick={() => agir(() => changerRole(m.id, "membre", nom))}
                      >
                        Retirer le rôle admin
                      </button>
                    ) : (
                      <button type="button" className="btn btn-violet btn-sm" disabled={enCours} onClick={() => agir(() => changerRole(m.id, "admin", nom))}>
                        Rendre admin
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      disabled={enCours}
                      onClick={() => {
                        setMessage(null);
                        setErreurRetrait(dernierAdmin ? "C'est le dernier admin : nomme d'abord un autre admin." : null);
                        setARetirer(m);
                      }}
                    >
                      {estMoi ? "Quitter l'organisation" : "Retirer"}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="help" style={{ margin: 0 }}>
        Règles : on ne change pas son propre rôle ; le dernier admin ne peut ni perdre son rôle ni être retiré (il faut d&apos;abord
        nommer un autre admin). Une personne retirée garde son compte, et ses fiches restent dans leur équipe.
      </p>

      {aRetirer && (
        <Fenetre
          titre={erreurRetrait ? "Retrait impossible" : aRetirer.id === moi ? "Quitter l'organisation ?" : "Retirer de l'organisation ?"}
          danger
          onFermer={() => !enCours && setARetirer(null)}
          actions={
            erreurRetrait ? (
              <button type="button" className="btn btn-ghost" onClick={() => setARetirer(null)}>
                Compris
              </button>
            ) : (
              <>
                <button type="button" className="btn btn-ghost" onClick={() => setARetirer(null)} disabled={enCours}>
                  Annuler
                </button>
                <button
                  type="button"
                  className="btn btn-danger-solid"
                  disabled={enCours}
                  onClick={() =>
                    demarrer(async () => {
                      const r = await retirerMembre(aRetirer.id, nomAffiche(aRetirer));
                      if (r.erreur) setErreurRetrait(r.erreur);
                      else {
                        setARetirer(null);
                        setMessage({ type: "success", texte: r.ok ?? "Personne retirée." });
                      }
                    })
                  }
                >
                  {enCours ? "Retrait…" : aRetirer.id === moi ? "Quitter l'organisation" : "Retirer"}
                </button>
              </>
            )
          }
        >
          {erreurRetrait ? (
            <Message type="error">{erreurRetrait}</Message>
          ) : (
            <div className="stack-sm">
              <p style={{ margin: 0 }}>
                {aRetirer.id === moi ? (
                  <>Tu ne feras plus partie de l&apos;organisation. Tu reviendras sur l&apos;écran Bienvenue.</>
                ) : (
                  <>
                    <strong>{nomAffiche(aRetirer)}</strong> ne fera plus partie de l&apos;organisation.
                  </>
                )}
              </p>
              <p className="muted" style={{ margin: 0 }}>
                Le compte est gardé, et ses fiches restent dans leur équipe. Un admin pourra la rajouter plus tard.
              </p>
            </div>
          )}
        </Fenetre>
      )}
    </>
  );
}
