"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { lireProfil } from "@/lib/auth";
import { cheminDeRetour } from "@/lib/extension";

/** Réponse renvoyée à un formulaire : un message d'erreur, d'info ou de succès, et les erreurs par champ. */
export type EtatFormulaire = {
  erreur?: string;
  info?: string;
  succes?: string;
  champs?: Partial<Record<"email" | "password", string>>;
  valeurs?: Record<string, string>;
};

const texte = (f: FormData, nom: string) => String(f.get(nom) ?? "").trim();
const EMAIL_VALIDE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/* ------------------------------------------------------------------ */
/* E1 Connexion                                                        */
/* ------------------------------------------------------------------ */
export async function seConnecter(_: EtatFormulaire, form: FormData): Promise<EtatFormulaire> {
  const email = texte(form, "email").toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!email || !password) {
    return { erreur: "Saisis ton e-mail et ton mot de passe.", valeurs: { email } };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (error.code === "email_not_confirmed") {
      return {
        erreur: "Ton adresse e-mail n'est pas encore confirmée : ouvre le lien reçu par e-mail, puis reconnecte-toi.",
        valeurs: { email },
      };
    }
    // Même message que l'e-mail soit inconnu ou le mot de passe faux (on ne dit pas lequel).
    return { erreur: "E-mail ou mot de passe incorrect.", valeurs: { email } };
  }

  const profil = await lireProfil();
  if (!profil?.idOrganisation) redirect("/bienvenue");
  // Retour à la page demandée avant la connexion (chemin interne seulement), sinon le Dashboard.
  redirect(cheminDeRetour(form.get("suivant")) ?? "/dashboard");
}

/* ------------------------------------------------------------------ */
/* E2 Inscription                                                      */
/* ------------------------------------------------------------------ */
export async function sInscrire(_: EtatFormulaire, form: FormData): Promise<EtatFormulaire> {
  const email = texte(form, "email").toLowerCase();
  const password = String(form.get("password") ?? "");
  const firstname = texte(form, "firstname");
  const lastname = texte(form, "lastname");
  const valeurs = { email, firstname, lastname };

  const champs: EtatFormulaire["champs"] = {};
  if (!EMAIL_VALIDE.test(email)) champs.email = "Saisis une adresse e-mail valide.";
  if (password.length < 8) champs.password = "Le mot de passe doit faire au moins 8 caractères.";
  if (champs.email || champs.password) return { champs, valeurs };

  // Prénom et nom facultatifs : envoyés seulement s'ils sont remplis (le trigger handle_new_user les recopie dans profiles).
  const metadonnees: Record<string, string> = {};
  if (firstname) metadonnees.firstname = firstname;
  if (lastname) metadonnees.lastname = lastname;

  const origine = (await headers()).get("origin") ?? "";
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: metadonnees, emailRedirectTo: `${origine}/auth/callback` },
  });

  const dejaUtilise =
    error?.code === "user_already_exists" ||
    error?.code === "email_exists" ||
    // Quand la confirmation par e-mail est activée, Supabase ne renvoie pas d'erreur pour un e-mail déjà pris :
    // il renvoie un compte sans « identité ».
    (!error && data.user && data.user.identities?.length === 0);
  if (dejaUtilise) {
    return { erreur: "Un compte existe déjà avec cet e-mail.", valeurs };
  }
  if (error) {
    // Trace côté serveur (terminal) pour comprendre un refus de Supabase. Ni e-mail ni mot de passe.
    console.error("[inscription] refus Supabase :", error.status, error.code, error.message);
    if (error.code === "weak_password") {
      return { champs: { password: "Ce mot de passe est trop faible : choisis-en un plus long ou plus varié." }, valeurs };
    }
    if (error.code === "over_email_send_rate_limit") {
      return { erreur: "Trop d'inscriptions en peu de temps. Réessaie dans quelques minutes.", valeurs };
    }
    return { erreur: "Le compte n'a pas pu être créé. Réessaie dans un instant.", valeurs };
  }

  if (data.session) redirect("/bienvenue");
  // Confirmation par e-mail activée dans Supabase : pas encore de session.
  return {
    info: "Compte créé. Ouvre le lien reçu par e-mail pour confirmer ton adresse : tu arriveras ensuite sur PowerBrain.",
  };
}

/* ------------------------------------------------------------------ */
/* Se déconnecter (menu de l'avatar, écran Bienvenue)                  */
/* ------------------------------------------------------------------ */
export async function seDeconnecter() {
  const supabase = await createClient();
  // « local » : on ferme seulement CETTE session (ce navigateur). Par défaut, Supabase ferme TOUTES les sessions
  // de la personne, y compris celle donnée à son IA par le connecteur MCP, qui se retrouvait déconnectée.
  await supabase.auth.signOut({ scope: "local" });
  redirect("/connexion");
}

/* ------------------------------------------------------------------ */
/* E3 Bienvenue                                                        */
/* ------------------------------------------------------------------ */
export async function creerOrganisation(_: EtatFormulaire, form: FormData): Promise<EtatFormulaire> {
  const profil = await lireProfil();
  if (!profil) redirect("/connexion");
  if (profil.idOrganisation) redirect("/dashboard");

  const nom = texte(form, "organisation");
  if (nom.length > 80) return { erreur: "Le nom est trop long (80 caractères au maximum).", valeurs: { organisation: nom } };

  const supabase = await createClient();
  // Une seule action en base (migration 0002) : organisation + « Mon équipe » + rôle admin.
  const { error } = await supabase.rpc("creer_organisation", { p_nom: nom });
  if (error) {
    if (error.message.includes("déjà")) redirect("/dashboard");
    return { erreur: "L'organisation n'a pas pu être créée. Réessaie dans un instant.", valeurs: { organisation: nom } };
  }
  redirect("/dashboard");
}

/** « Actualiser » : un admin m'a-t-il ajouté·e entre-temps ? */
export async function actualiserBienvenue(): Promise<EtatFormulaire> {
  const profil = await lireProfil();
  if (!profil) redirect("/connexion");
  if (profil.idOrganisation) redirect("/dashboard");
  return { info: "Aucun admin ne t'a encore ajouté·e à une organisation. Tu peux aussi créer la tienne." };
}

/* ------------------------------------------------------------------ */
/* E13 Mon profil                                                      */
/* ------------------------------------------------------------------ */
export async function enregistrerProfil(_: EtatFormulaire, form: FormData): Promise<EtatFormulaire> {
  const profil = await lireProfil();
  if (!profil) redirect("/connexion");

  const firstname = texte(form, "firstname");
  const lastname = texte(form, "lastname");
  if (firstname.length > 60 || lastname.length > 60) {
    return { erreur: "Prénom et nom : 60 caractères au maximum.", valeurs: { firstname, lastname } };
  }

  const supabase = await createClient();
  // Seuls le prénom et le nom changent ; la personne est celle de la session (jamais un id envoyé par le navigateur).
  const { error, count } = await supabase
    .from("profiles")
    .update({ firstname: firstname || null, lastname: lastname || null }, { count: "exact" })
    .eq("id", profil.id);
  // Erreur, ou refus silencieux de la RLS (0 ligne modifiée).
  if (error || !count) return { erreur: "Le profil n'a pas pu être enregistré. Réessaie dans un instant.", valeurs: { firstname, lastname } };

  refresh(); // l'en-tête et l'avatar se mettent à jour
  return { succes: "Profil enregistré.", valeurs: { firstname, lastname } };
}
