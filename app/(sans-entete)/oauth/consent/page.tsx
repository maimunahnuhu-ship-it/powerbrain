import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { lireProfil } from "@/lib/auth";
import { autoriserAcces, refuserAcces } from "@/app/actions/oauth";
import { seDeconnecter } from "@/app/actions/compte";
import { Message } from "@/components/message";

export const metadata: Metadata = { title: "Autoriser l'accès" };

/**
 * Connecteur MCP en ligne : « Autoriser <IA> à accéder à ton cerveau PowerBrain ? ».
 * Supabase Auth (serveur OAuth 2.1) envoie ici la personne avec « ?authorization_id=… » ; sans connexion,
 * le proxy passe par /connexion puis revient ici (?suivant=). Rien n'est accordé sans le clic « Autoriser ».
 * L'adresse est lue sous <Suspense> (Cache Components) : le reste de la page est préparé au build.
 */
export default function PageConsentement({ searchParams }: PageProps<"/oauth/consent">) {
  return (
    <Suspense fallback={<div className="panel" aria-busy="true" style={{ minHeight: 360 }} />}>
      <Consentement searchParams={searchParams} />
    </Suspense>
  );
}

/** Ce que l'IA pourra faire : exactement les outils du connecteur (lib/mcp/outils.ts), avec les droits de la personne. */
function ceQueLIaPourraFaire(admin: boolean): string[] {
  return [
    "chercher et lire les fiches que tu peux voir",
    "créer, modifier et relier des fiches, en ton nom",
    admin
      ? "supprimer définitivement des fiches de ton organisation, après t'avoir demandé confirmation"
      : "supprimer définitivement tes propres fiches, après t'avoir demandé confirmation",
    ...(admin ? ["créer des équipes dans ton organisation"] : []),
  ];
}
const CE_QU_ELLE_NE_POURRA_PAS_FAIRE =
  "changer l'équipe ou l'auteur d'une fiche, renommer ou supprimer des équipes, ni gérer les membres et leurs rôles";

const SCOPES: Record<string, string> = {
  openid: "ton identifiant PowerBrain",
  email: "ton adresse e-mail",
  profile: "ton prénom et ton nom",
  phone: "ton numéro de téléphone",
};

async function Consentement({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const id = typeof sp.authorization_id === "string" ? sp.authorization_id : "";
  const erreur = sp.erreur === "1";

  if (!id) {
    return (
      <div className="panel stack">
        <h1 style={{ fontFamily: "var(--font-head)", fontSize: 22 }}>Demande d&apos;accès incomplète</h1>
        <Message type="error">
          Il manque la demande d&apos;autorisation. Relance la connexion du connecteur PowerBrain depuis ton IA (Claude, ChatGPT…).
        </Message>
      </div>
    );
  }

  const profil = await lireProfil();
  if (!profil) redirect(`/connexion?suivant=${encodeURIComponent(`/oauth/consent?authorization_id=${id}`)}`);

  const supabase = await createClient();
  const { data, error } = await supabase.auth.oauth.getAuthorizationDetails(id);
  if (error || !data) {
    return (
      <div className="panel stack">
        <h1 style={{ fontFamily: "var(--font-head)", fontSize: 22 }}>Demande d&apos;accès expirée</h1>
        <Message type="error">
          Cette demande d&apos;autorisation est invalide ou a expiré. Relance la connexion du connecteur PowerBrain depuis ton IA.
        </Message>
      </div>
    );
  }
  // Déjà autorisé auparavant : Supabase renvoie directement l'adresse de retour vers l'IA.
  if (!("authorization_id" in data)) redirect(data.redirect_url);

  const nomIa = data.client.name?.trim() || "Une application";
  let site = data.redirect_uri;
  try {
    site = new URL(data.redirect_uri).host;
  } catch {
    /* adresse affichée telle quelle */
  }
  const scopes = (data.scope ?? "").split(" ").filter(Boolean).map((s) => SCOPES[s] ?? s);
  const portee = profil.role === "admin" ? "toutes les équipes de ton organisation" : "ton équipe";

  return (
    <div className="panel stack">
      <span className="eyebrow">Connecteur MCP</span>
      <h1 id="titre" style={{ fontFamily: "var(--font-head)", fontSize: 22, margin: 0 }}>
        Autoriser {nomIa} ?
      </h1>
      <p className="muted" style={{ margin: 0 }}>
        <strong style={{ color: "var(--text)" }}>{nomIa}</strong> demande l&apos;accès à ton cerveau PowerBrain.
      </p>

      {erreur && <Message type="error">La décision n&apos;a pas pu être enregistrée. Réessaie, ou relance la connexion depuis ton IA.</Message>}

      <div className="stack-sm">
        <span className="label">Avec tes droits ({portee}), elle pourra :</span>
        <ul className="muted stack-sm" style={{ margin: 0, paddingLeft: 18, listStyle: "disc" }}>
          {ceQueLIaPourraFaire(profil.role === "admin").map((t) => (
            <li key={t}>{t}</li>
          ))}
          {scopes.length > 0 && <li>connaître {scopes.join(", ")}</li>}
        </ul>
        <span className="help">Elle ne pourra pas {CE_QU_ELLE_NE_POURRA_PAS_FAIRE}.</span>
      </div>

      <dl className="stack-sm" style={{ margin: 0 }}>
        <div className="row" style={{ gap: 6, flexWrap: "wrap" }}>
          <dt className="help">Compte :</dt>
          <dd style={{ margin: 0, overflowWrap: "anywhere" }}>
            {profil.email}
            {profil.organisation ? ` — ${profil.organisation}` : ""}
          </dd>
        </div>
        <div className="row" style={{ gap: 6, flexWrap: "wrap" }}>
          <dt className="help">Retour vers :</dt>
          <dd className="mono" style={{ margin: 0, overflowWrap: "anywhere" }}>
            {site}
          </dd>
        </div>
      </dl>

      <div className="row consentement-boutons" style={{ justifyContent: "flex-end" }}>
        <form action={refuserAcces}>
          <input type="hidden" name="authorization_id" value={id} />
          <button type="submit" className="btn btn-ghost">
            Refuser
          </button>
        </form>
        <form action={autoriserAcces}>
          <input type="hidden" name="authorization_id" value={id} />
          <button type="submit" className="btn btn-primary">
            Autoriser
          </button>
        </form>
      </div>

      <p className="help" style={{ margin: 0 }}>
        Pour couper l&apos;accès plus tard, supprime le connecteur PowerBrain dans les réglages de ton IA.
      </p>
      <form action={seDeconnecter}>
        <button type="submit" className="btn btn-ghost btn-sm">
          Ce n&apos;est pas toi ? Se déconnecter
        </button>
      </form>
    </div>
  );
}
