import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Profil } from "@/lib/auth";
import { equipesOrganisation } from "@/lib/fiches";

/** Données des écrans d'administration (Lot 5). Réservé à l'admin : la page appelle exigerAdmin() avant. */

export type EquipeAdmin = { id: number; nom: string; fiches: number; membres: number };
export type MembreAdmin = {
  id: string;
  firstname: string | null;
  lastname: string | null;
  email: string;
  role: "admin" | "membre";
  idEquipe: number | null;
};

/** Les équipes de l'organisation, avec leur nombre de fiches et de membres. */
export async function equipesAvecCompteurs(profil: Profil): Promise<EquipeAdmin[]> {
  const supabase = await createClient();
  const equipes = await equipesOrganisation(profil.idOrganisation!);
  const ids = equipes.map((e) => e.id);
  if (!ids.length) return [];
  const [fiches, membres] = await Promise.all([
    supabase.from("fiches").select("id_equipe").in("id_equipe", ids).range(0, 99999),
    supabase.from("profiles").select("id_equipe").eq("id_organisation", profil.idOrganisation!),
  ]);
  if (fiches.error) throw new Error("Fiches illisibles : " + fiches.error.message);
  if (membres.error) throw new Error("Membres illisibles : " + membres.error.message);
  const compter = (lignes: { id_equipe: number | null }[], id: number) => lignes.filter((l) => l.id_equipe === id).length;
  return equipes.map((e) => ({ ...e, fiches: compter(fiches.data, e.id), membres: compter(membres.data, e.id) }));
}

/** Les personnes de l'organisation (admins d'abord, puis par nom affiché). */
export async function membresOrganisation(profil: Profil): Promise<MembreAdmin[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, firstname, lastname, email, role, id_equipe")
    .eq("id_organisation", profil.idOrganisation!);
  if (error) throw new Error("Membres illisibles : " + error.message);
  const nom = (m: { firstname: string | null; lastname: string | null; email: string }) =>
    `${m.firstname ?? ""} ${m.lastname ?? ""}`.trim() || m.email;
  return (data ?? [])
    .map((m) => ({
      id: m.id,
      firstname: m.firstname,
      lastname: m.lastname,
      email: m.email,
      role: (m.role === "admin" ? "admin" : "membre") as MembreAdmin["role"],
      idEquipe: m.id_equipe,
    }))
    .sort((a, b) => (a.role === b.role ? nom(a).localeCompare(nom(b), "fr") : a.role === "admin" ? -1 : 1));
}
