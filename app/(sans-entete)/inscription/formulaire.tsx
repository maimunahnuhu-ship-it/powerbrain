"use client";

import Link from "next/link";
import { useActionState } from "react";
import { sInscrire, type EtatFormulaire } from "@/app/actions/compte";
import { Message } from "@/components/message";

export function FormulaireInscription() {
  const [etat, action, enCours] = useActionState<EtatFormulaire, FormData>(sInscrire, {});
  const v = etat.valeurs ?? {};

  if (etat.info) {
    return (
      <div className="panel stack">
        <h1 style={{ fontFamily: "var(--font-head)", fontSize: 22 }}>Vérifie ta boîte mail</h1>
        <Message type="info">{etat.info}</Message>
        <p className="muted" style={{ margin: 0, textAlign: "center" }}>
          <Link href="/connexion">Retour à la connexion</Link>
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="panel stack" noValidate aria-labelledby="titre" key={JSON.stringify(v)}>
      <h1 id="titre" style={{ fontFamily: "var(--font-head)", fontSize: 22 }}>
        Créer mon compte
      </h1>
      {etat.erreur && (
        <Message type="error">
          {etat.erreur}
          {etat.erreur.startsWith("Un compte existe déjà") && (
            <>
              {" "}
              <Link href="/connexion">Se connecter</Link>
            </>
          )}
        </Message>
      )}
      <div className={`field${etat.champs?.email ? " has-error" : ""}`}>
        <label htmlFor="email">
          E-mail <span className="req">*</span>
        </label>
        <input
          className="input"
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          defaultValue={v.email}
          aria-invalid={!!etat.champs?.email}
          aria-describedby={etat.champs?.email ? "email-err" : undefined}
          required
        />
        <span className="field-error" id="email-err">
          ! {etat.champs?.email}
        </span>
      </div>
      <div className={`field${etat.champs?.password ? " has-error" : ""}`}>
        <label htmlFor="password">
          Mot de passe <span className="req">*</span>
        </label>
        <input
          className="input"
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          aria-invalid={!!etat.champs?.password}
          aria-describedby="password-aide"
          required
        />
        <span className="help" id="password-aide">
          8 caractères au minimum.
        </span>
        <span className="field-error">! {etat.champs?.password}</span>
      </div>
      <div className="row" style={{ alignItems: "flex-start" }}>
        <div className="field" style={{ flex: "1 1 150px" }}>
          <label htmlFor="firstname">
            Prénom <span className="help">— facultatif</span>
          </label>
          <input className="input" id="firstname" name="firstname" autoComplete="given-name" defaultValue={v.firstname} />
        </div>
        <div className="field" style={{ flex: "1 1 150px" }}>
          <label htmlFor="lastname">
            Nom <span className="help">— facultatif</span>
          </label>
          <input className="input" id="lastname" name="lastname" autoComplete="family-name" defaultValue={v.lastname} />
        </div>
      </div>
      <button className="btn btn-primary" type="submit" disabled={enCours}>
        {enCours ? "Création…" : "Créer mon compte"}
      </button>
      <p className="muted" style={{ margin: 0, textAlign: "center" }}>
        Déjà un compte ? <Link href="/connexion">Se connecter</Link>
      </p>
    </form>
  );
}
