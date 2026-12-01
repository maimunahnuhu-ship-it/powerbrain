import { test, expect } from "@playwright/test";
import type { SupabaseClient } from "@supabase/supabase-js";
import { COMPTES, PREFIXE, unique, clientConnecte, monProfil, creerFicheTest, supprimerFichesTest } from "./outils";

/**
 * Attaques A2 à A10 (docs/securite.md, § 6) : faites HORS de l'interface, directement contre l'API Supabase,
 * avec la clé publique et le jeton d'une personne connectée. Chaque test vérifie que l'attaque est REFUSÉE :
 * rien lu, rien modifié. Un refus de la RLS est souvent silencieux (0 ligne) : on relit donc toujours la base
 * avec un compte qui a le droit, pour prouver que rien n'a changé.
 */

let lea: SupabaseClient, tom: SupabaseClient, admin: SupabaseClient;
let pLea: Awaited<ReturnType<typeof monProfil>>;
let pTom: Awaited<ReturnType<typeof monProfil>>;
let pAdmin: Awaited<ReturnType<typeof monProfil>>;
let ficheLea: number; // Léa, dans son équipe (Marketing)
let ficheAdminMarketing: number; // l'admin, dans l'équipe de Léa
let ficheTomProduit: number; // Tom, dans une autre équipe (Produit)

test.describe.configure({ mode: "serial" });

test.beforeAll(async () => {
  [lea, tom, admin] = await Promise.all([clientConnecte(COMPTES.lea), clientConnecte(COMPTES.tom), clientConnecte(COMPTES.admin)]);
  [pLea, pTom, pAdmin] = await Promise.all([monProfil(lea), monProfil(tom), monProfil(admin)]);
  // Préconditions des comptes de test : sans elles, les attaques ne prouveraient rien.
  expect(pLea.role).toBe("membre");
  expect(pTom.role).toBe("membre");
  expect(pAdmin.role).toBe("admin");
  expect(pLea.id_equipe).not.toBe(pTom.id_equipe);
  expect(pLea.id_organisation).toBe(pAdmin.id_organisation);

  await supprimerFichesTest(admin); // restes d'un essai précédent interrompu
  const id = unique();
  ficheLea = await creerFicheTest(lea, { titre: `${PREFIXE} Léa ${id}`, id_equipe: pLea.id_equipe, id_auteur: pLea.id });
  ficheAdminMarketing = await creerFicheTest(admin, { titre: `${PREFIXE} Admin ${id}`, id_equipe: pLea.id_equipe, id_auteur: pAdmin.id });
  ficheTomProduit = await creerFicheTest(tom, { titre: `${PREFIXE} Tom ${id}`, id_equipe: pTom.id_equipe, id_auteur: pTom.id });
});

test.afterAll(async () => {
  await supprimerFichesTest(admin);
  const { count } = await admin.from("fiches").select("id_fiche", { count: "exact", head: true }).like("titre", `${PREFIXE}%`);
  expect(count).toBe(0);
});

/** L'admin (qui voit tout son organisation) relit une fiche. */
async function ficheVueParAdmin(id: number) {
  const { data } = await admin.from("fiches").select("id_fiche, id_equipe, id_auteur, titre").eq("id_fiche", id).maybeSingle();
  return data;
}

test("A2 — Membre : lire les fiches d'une autre équipe ou organisation → 0 ligne", async () => {
  // La fiche existe bien (l'admin la voit)…
  expect(await ficheVueParAdmin(ficheTomProduit)).not.toBeNull();

  // … mais Léa ne la voit pas, ni par son id, ni par l'équipe de Tom.
  const parId = await lea.from("fiches").select("id_fiche").eq("id_fiche", ficheTomProduit);
  expect(parId.error).toBeNull();
  expect(parId.data).toHaveLength(0);

  const parEquipe = await lea.from("fiches").select("id_fiche").eq("id_equipe", pTom.id_equipe);
  expect(parEquipe.error).toBeNull();
  expect(parEquipe.data).toHaveLength(0);

  // Sans aucun filtre, Léa ne reçoit que des fiches de SON équipe (donc rien d'une autre organisation).
  const tout = await lea.from("fiches").select("id_equipe").limit(1000);
  expect(tout.error).toBeNull();
  expect(tout.data!.length).toBeGreaterThan(0);
  expect(new Set(tout.data!.map((f) => f.id_equipe))).toEqual(new Set([pLea.id_equipe]));

  // Même chose pour les équipes et les organisations.
  const equipes = await lea.from("equipes").select("id_equipe, id_organisation");
  expect(equipes.data!.map((e) => e.id_equipe)).toEqual([pLea.id_equipe]);
  const orgas = await lea.from("organisations").select("id_organisation");
  expect(orgas.data!.map((o) => o.id_organisation)).toEqual([pLea.id_organisation]);
});

test("A3 — Membre : changer son role en admin → refusé", async () => {
  const r = await lea.from("profiles").update({ role: "admin" }).eq("id", pLea.id);
  expect(r.error, "la base doit refuser").not.toBeNull();
  expect(r.error!.code).toBe("42501"); // permission denied (pas de droit sur la colonne role)

  const r2 = await lea.from("profiles").update({ id_equipe: pTom.id_equipe }).eq("id", pLea.id);
  expect(r2.error).not.toBeNull();

  expect((await monProfil(lea)).role).toBe("membre");
  expect((await monProfil(lea)).id_equipe).toBe(pLea.id_equipe);
});

test("A4 — Membre : changer l'id_equipe (ou l'auteur) d'une fiche → refusé", async () => {
  const r = await lea.from("fiches").update({ id_equipe: pTom.id_equipe }).eq("id_fiche", ficheLea);
  expect(r.error, "la base doit refuser").not.toBeNull();
  expect(r.error!.code).toBe("42501");

  const r2 = await lea.from("fiches").update({ id_auteur: pTom.id }).eq("id_fiche", ficheLea);
  expect(r2.error).not.toBeNull();

  const apres = await ficheVueParAdmin(ficheLea);
  expect(apres!.id_equipe).toBe(pLea.id_equipe);
  expect(apres!.id_auteur).toBe(pLea.id);
});

test("A5 — Membre : créer une fiche dans une autre équipe → refusé", async () => {
  const titre = `${PREFIXE} A5 ${unique()}`;
  const r = await lea.from("fiches").insert({ titre, contenu: "attaque", tags: [], source: "main", id_equipe: pTom.id_equipe, id_auteur: pLea.id });
  expect(r.error, "la base doit refuser").not.toBeNull();
  expect(r.error!.code).toBe("42501"); // new row violates row-level security policy

  const { data } = await admin.from("fiches").select("id_fiche").eq("titre", titre);
  expect(data).toHaveLength(0);
});

test("A6 — Membre : créer une fiche au nom d'un autre auteur → refusé", async () => {
  const titre = `${PREFIXE} A6 ${unique()}`;
  const r = await lea.from("fiches").insert({ titre, contenu: "attaque", tags: [], source: "main", id_equipe: pLea.id_equipe, id_auteur: pAdmin.id });
  expect(r.error, "la base doit refuser").not.toBeNull();
  expect(r.error!.code).toBe("42501");

  const { data } = await admin.from("fiches").select("id_fiche").eq("titre", titre);
  expect(data).toHaveLength(0);
});

test("A7 — Membre : supprimer la fiche d'un autre → 0 ligne", async () => {
  // Fiche de l'admin dans l'équipe de Léa : Léa la voit, mais n'en est pas l'autrice.
  const r = await lea.from("fiches").delete({ count: "exact" }).eq("id_fiche", ficheAdminMarketing);
  expect(r.error).toBeNull(); // refus silencieux…
  expect(r.count).toBe(0); // … 0 ligne supprimée
  expect(await ficheVueParAdmin(ficheAdminMarketing)).not.toBeNull();

  // Fiche de Tom dans une autre équipe.
  const r2 = await lea.from("fiches").delete({ count: "exact" }).eq("id_fiche", ficheTomProduit);
  expect(r2.error).toBeNull();
  expect(r2.count).toBe(0);
  expect(await ficheVueParAdmin(ficheTomProduit)).not.toBeNull();
});

test("A8 — Membre : appeler creer_equipe ou changer_role → refusé (« Réservé aux admins »)", async () => {
  const nom = `E2E A8 ${unique()}`;
  const r = await lea.rpc("creer_equipe", { p_nom: nom });
  expect(r.error, "la base doit refuser").not.toBeNull();
  expect(r.error!.message).toContain("Réservé aux admins");
  const { data: equipes } = await admin.from("equipes").select("id_equipe").eq("nom", nom);
  expect(equipes).toHaveLength(0);

  const r2 = await lea.rpc("changer_role", { p_membre: pTom.id, p_role: "admin" });
  expect(r2.error, "la base doit refuser").not.toBeNull();
  expect(r2.error!.message).toContain("Réservé aux admins");
  expect((await monProfil(tom)).role).toBe("membre");

  // Et sur elle-même : toujours refusé.
  const r3 = await lea.rpc("changer_role", { p_membre: pLea.id, p_role: "admin" });
  expect(r3.error).not.toBeNull();
  expect((await monProfil(lea)).role).toBe("membre");
});

test("A9 — Admin : lire les profils d'une autre organisation → 0 ligne", async () => {
  // Profils hors de son organisation (autre organisation, ou sans organisation).
  const r = await admin.from("profiles").select("id, email").or(`id_organisation.is.null,id_organisation.neq.${pAdmin.id_organisation}`);
  expect(r.error).toBeNull();
  expect(r.data).toHaveLength(0);

  // Sans filtre : uniquement des profils de son organisation.
  const tout = await admin.from("profiles").select("id_organisation");
  expect(tout.error).toBeNull();
  expect(tout.data!.length).toBeGreaterThanOrEqual(3);
  expect(new Set(tout.data!.map((p) => p.id_organisation))).toEqual(new Set([pAdmin.id_organisation]));

  // Les organisations : seulement la sienne.
  const orgas = await admin.from("organisations").select("id_organisation");
  expect(orgas.data!.map((o) => o.id_organisation)).toEqual([pAdmin.id_organisation]);
});

test("A10 — Lien entre deux fiches de deux équipes → refusé", async () => {
  const paire = (a: number, b: number) => ({ fiche_1: Math.min(a, b), fiche_2: Math.max(a, b) });

  // Léa (membre) : la fiche de Tom n'est pas dans une équipe visible. Deux barrières : le trigger
  // liens_meme_equipe (il passe AVANT la vérification de la RLS, d'où son message) et la policy d'insertion.
  const r = await lea.from("liens").insert(paire(ficheLea, ficheTomProduit));
  expect(r.error, "la base doit refuser").not.toBeNull();
  expect(r.error!.message).toContain("même équipe");

  // L'admin voit les deux équipes, mais le trigger liens_meme_equipe refuse quand même.
  const r2 = await admin.from("liens").insert(paire(ficheAdminMarketing, ficheTomProduit));
  expect(r2.error, "la base doit refuser").not.toBeNull();
  expect(r2.error!.message).toContain("même équipe");

  const { data } = await admin
    .from("liens")
    .select("id_lien")
    .in("fiche_1", [ficheLea, ficheAdminMarketing, ficheTomProduit])
    .in("fiche_2", [ficheLea, ficheAdminMarketing, ficheTomProduit]);
  expect(data).toHaveLength(0);
});
