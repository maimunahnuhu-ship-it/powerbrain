"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { lireProfil } from "@/lib/auth";
import { equipesOrganisation, ficheVisible, peutModifier } from "@/lib/fiches";
import { ordreLien } from "@/lib/fiches-regles";

/**
 * Créer et retirer un lien entre deux fiches (Lot 3, ecrans.md E8, brief M6 et M7).
 * Droits vérifiés ici, côté serveur : les deux fiches doivent être visibles, dans la même équipe,
 * et la personne doit pouvoir les modifier (membre de l'équipe ou admin de l'organisation).
 * Un lien est toujours enregistré avec fiche_1 < fiche_2 (le plus petit id en premier).
 */

type Resultat = { erreur?: string; ok?: string };

async function verifier(idA: number, idB: number) {
  const profil = await lireProfil();
  if (!profil) redirect("/connexion");
  if (!profil.idOrganisation) redirect("/bienvenue");
  if (!Number.isInteger(idA) || !Number.isInteger(idB) || idA === idB) {
    return { erreur: "Une fiche ne peut pas être reliée à elle-même." } as const;
  }
  const [a, b, equipes] = await Promise.all([
    ficheVisible(profil, idA),
    ficheVisible(profil, idB),
    equipesOrganisation(profil.idOrganisation),
  ]);
  if (!a || !b) return { erreur: "Fiche introuvable." } as const;
  if (a.idEquipe !== b.idEquipe) return { erreur: "Seules les fiches d'une même équipe peuvent être reliées." } as const;
  if (!peutModifier(profil, a, equipes)) return { erreur: "Tu n'as pas le droit de relier les fiches de cette équipe." } as const;
  return { a, b, ...ordreLien(a.id, b.id) } as const;
}

export async function relierFiches(idA: number, idB: number): Promise<Resultat> {
  const v = await verifier(idA, idB);
  if ("erreur" in v) return { erreur: v.erreur };

  const supabase = await createClient();
  const { error } = await supabase.from("liens").insert({ fiche_1: v.fiche1, fiche_2: v.fiche2 });
  if (error) {
    if (error.code === "23505") return { erreur: `« ${v.a.titre} » et « ${v.b.titre} » sont déjà reliées.` };
    console.error("[lien] création refusée :", error.code, error.message);
    return { erreur: "Le lien n'a pas pu être créé. Réessaie dans un instant." };
  }
  revalidatePath("/", "layout"); // la fiche, la liste, le filtre « Isolées » et le cerveau se mettent à jour
  return { ok: `Lien créé avec « ${v.b.titre} ».` };
}

export async function retirerLien(idA: number, idB: number): Promise<Resultat> {
  const v = await verifier(idA, idB);
  if ("erreur" in v) return { erreur: v.erreur };

  const supabase = await createClient();
  const { error, count } = await supabase
    .from("liens")
    .delete({ count: "exact" })
    .eq("fiche_1", v.fiche1)
    .eq("fiche_2", v.fiche2);
  if (error) {
    console.error("[lien] suppression refusée :", error.code, error.message);
    return { erreur: "Le lien n'a pas pu être retiré. Réessaie dans un instant." };
  }
  revalidatePath("/", "layout");
  if (!count) return { erreur: "Ces deux fiches n'étaient plus reliées." };
  return { ok: "Lien retiré. Les deux fiches restent." };
}
