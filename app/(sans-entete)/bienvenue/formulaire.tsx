"use client";

import { useActionState } from "react";
import { actualiserBienvenue, creerOrganisation, seDeconnecter, type EtatFormulaire } from "@/app/actions/compte";
import { Message } from "@/components/message";

export function FormulaireBienvenue({ prenom, email }: { prenom: string | null; email: string }) {
  const [etat, creer, creation] = useActionState<EtatFormulaire, FormData>(creerOrganisation, {});
  const [etatActu, actualiser, actualisation] = useActionState<EtatFormulaire>(actualiserBienvenue, {});

  return (
    <div className="panel stack">
      <h1 id="titre" style={{ fontFamily: "var(--font-head)", fontSize: 22 }}>
        Bienvenue{prenom?.trim() ? `, ${prenom.trim()}` : ""} !
      </h1>
      <p className="muted" style={{ margin: 0 }}>
        Si un admin doit t&apos;ajouter à son organisation, donne-lui ton e-mail :{" "}
        <strong style={{ color: "var(--link)", overflowWrap: "anywhere" }}>{email}</strong>. Sinon, crée ton organisation.
      </p>

      {etatActu.info && <Message type="info">{etatActu.info}</Message>}
      {etat.erreur && <Message type="error">{etat.erreur}</Message>}

      <form action={creer} className="stack" noValidate aria-labelledby="titre">
        <div className="field">
          <label htmlFor="organisation">Nom de ton organisation</label>
          <input
            className="input"
            id="organisation"
            name="organisation"
            placeholder="Mon organisation"
            autoComplete="organization"
            maxLength={80}
            defaultValue={etat.valeurs?.organisation}
            aria-describedby="organisation-aide"
          />
          <span className="help" id="organisation-aide">
            Facultatif : « Mon organisation » si tu le laisses vide. Une première équipe, « Mon équipe », est créée avec.
            Tu deviens admin.
          </span>
        </div>
        <button className="btn btn-primary" type="submit" disabled={creation}>
          {creation ? "Création…" : "Créer mon organisation"}
        </button>
      </form>

      <div className="row" style={{ justifyContent: "space-between" }}>
        <form action={actualiser}>
          <button type="submit" className="btn btn-ghost btn-sm" disabled={actualisation}>
            {actualisation ? "Vérification…" : "Actualiser"}
          </button>
        </form>
        <form action={seDeconnecter}>
          <button type="submit" className="btn btn-ghost btn-sm">
            Se déconnecter
          </button>
        </form>
      </div>
    </div>
  );
}
