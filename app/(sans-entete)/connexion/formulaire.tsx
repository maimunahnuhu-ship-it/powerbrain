"use client";

import Link from "next/link";
import { useActionState } from "react";
import { seConnecter, type EtatFormulaire } from "@/app/actions/compte";
import { Message } from "@/components/message";

export function FormulaireConnexion() {
  const [etat, action, enCours] = useActionState<EtatFormulaire, FormData>(seConnecter, {});

  return (
    <form action={action} className="panel stack" noValidate aria-labelledby="titre">
      <h1 id="titre" style={{ fontFamily: "var(--font-head)", fontSize: 22 }}>
        Se connecter
      </h1>
      {etat.erreur && <Message type="error">{etat.erreur}</Message>}
      <div className="field">
        <label htmlFor="email">E-mail</label>
        <input
          className="input"
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="prenom@exemple.fr"
          defaultValue={etat.valeurs?.email}
          key={etat.valeurs?.email}
          required
        />
      </div>
      <div className="field">
        <label htmlFor="password">Mot de passe</label>
        <input className="input" id="password" name="password" type="password" autoComplete="current-password" required />
      </div>
      <button className="btn btn-primary" type="submit" disabled={enCours}>
        {enCours ? "Connexion…" : "Se connecter"}
      </button>
      <p className="muted" style={{ margin: 0, textAlign: "center" }}>
        Pas encore de compte ? <Link href="/inscription">Créer un compte</Link>
      </p>
    </form>
  );
}
