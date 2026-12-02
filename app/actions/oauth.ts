"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * Connecteur MCP en ligne : décision de la personne sur la page /oauth/consent.
 * C'est Supabase Auth (serveur OAuth 2.1) qui crée le code d'autorisation puis le jeton de l'IA,
 * seulement pour la personne connectée (sa session) et seulement si elle clique sur « Autoriser ».
 */

const idValide = (v: FormDataEntryValue | null) => {
  const id = String(v ?? "").trim();
  return /^[A-Za-z0-9._~-]{1,200}$/.test(id) ? id : null;
};

async function decider(form: FormData, accord: boolean) {
  const id = idValide(form.get("authorization_id"));
  if (!id) redirect("/oauth/consent?erreur=1");
  const supabase = await createClient();
  const { data, error } = accord
    ? await supabase.auth.oauth.approveAuthorization(id)
    : await supabase.auth.oauth.denyAuthorization(id);
  if (error || !data?.redirect_url) {
    console.error("[oauth] décision refusée par Supabase :", error?.message);
    redirect(`/oauth/consent?authorization_id=${encodeURIComponent(id)}&erreur=1`);
  }
  // Retour vers l'IA (adresse de retour enregistrée et vérifiée par Supabase), avec le code ou le refus.
  redirect(data.redirect_url);
}

export async function autoriserAcces(form: FormData) {
  await decider(form, true);
}

export async function refuserAcces(form: FormData) {
  await decider(form, false);
}
