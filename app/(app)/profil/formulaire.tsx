"use client";

import { useActionState, useState } from "react";
import { enregistrerProfil, type EtatFormulaire } from "@/app/actions/compte";
import { Message } from "@/components/message";
import { initiales, libelleRole, nomAffiche } from "@/lib/personne";

type Props = { firstname: string; lastname: string; email: string; equipe: string; role: "admin" | "membre" };

export function FormulaireProfil({ firstname, lastname, email, equipe, role }: Props) {
  const [etat, action, enCours] = useActionState<EtatFormulaire, FormData>(enregistrerProfil, {});
  // Aperçu en direct : l'avatar et le nom affiché suivent la saisie.
  const [prenom, setPrenom] = useState(firstname);
  const [nom, setNom] = useState(lastname);
  const apercu = { firstname: prenom, lastname: nom, email };

  return (
    <form action={action} className="panel stack" noValidate aria-labelledby="titre">
      <div className="row" style={{ gap: 16, flexWrap: "nowrap" }}>
        <span className="avatar lg" style={{ cursor: "default", flexShrink: 0 }} aria-hidden="true">
          {initiales(apercu)}
        </span>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontFamily: "var(--font-head)", fontSize: 20, fontWeight: 700, overflowWrap: "anywhere" }}>
            {nomAffiche(apercu)}
          </div>
          <div className="help">L&apos;avatar affiche tes initiales.</div>
        </div>
      </div>

      {etat.erreur && <Message type="error">{etat.erreur}</Message>}
      {etat.succes && !enCours && <Message type="success">{etat.succes}</Message>}

      <div className="row" style={{ alignItems: "flex-start" }}>
        <div className="field" style={{ flex: "1 1 200px" }}>
          <label htmlFor="firstname">
            Prénom <span className="help">— facultatif</span>
          </label>
          <input
            className="input"
            id="firstname"
            name="firstname"
            autoComplete="given-name"
            maxLength={60}
            value={prenom}
            onChange={(e) => setPrenom(e.target.value)}
          />
        </div>
        <div className="field" style={{ flex: "1 1 200px" }}>
          <label htmlFor="lastname">
            Nom <span className="help">— facultatif</span>
          </label>
          <input
            className="input"
            id="lastname"
            name="lastname"
            autoComplete="family-name"
            maxLength={60}
            value={nom}
            onChange={(e) => setNom(e.target.value)}
          />
        </div>
      </div>
      <p className="help" style={{ margin: 0 }}>
        Si tu laisses ces champs vides, c&apos;est ton e-mail qui s&apos;affiche.
      </p>

      <div className="field">
        <label htmlFor="email">E-mail</label>
        <input className="input" id="email" value={email} readOnly />
      </div>
      <div className="row" style={{ alignItems: "flex-start" }}>
        <div className="field" style={{ flex: "1 1 200px" }}>
          <span className="label">Équipe</span>
          <span>{equipe}</span>
        </div>
        <div className="field" style={{ flex: "1 1 200px" }}>
          <span className="label">Rôle</span>
          <span>
            <span className={`badge badge-${role}`}>{libelleRole(role)}</span>
          </span>
        </div>
      </div>
      <div className="row" style={{ justifyContent: "flex-end" }}>
        <button className="btn btn-primary" type="submit" disabled={enCours}>
          {enCours ? "Enregistrement…" : "Enregistrer"}
        </button>
      </div>
    </form>
  );
}
