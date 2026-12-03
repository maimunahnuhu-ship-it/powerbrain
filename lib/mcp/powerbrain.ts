/**
 * Accès à PowerBrain pour les serveurs MCP, TOUJOURS AVEC LE COMPTE DE LA PERSONNE :
 *  - serveur local (mcp-server/) : e-mail + mot de passe (Supabase Auth) ;
 *  - connecteur en ligne (app/mcp) : le jeton OAuth que Supabase a donné à l'IA après l'accord de la personne.
 * Jamais de clé secrète : chaque requête passe par la RLS, exactement comme dans l'application.
 * Un membre ne voit et n'écrit que dans son équipe ; l'admin, dans toute son organisation.
 * Partagé par les deux serveurs : imports relatifs en « .ts », sans alias « @/ » (Node le lance aussi tel quel).
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  LIMITES,
  cleAutorisee,
  correspond,
  extrait,
  memeTitre,
  nettoyerTags,
  ordreLien,
  referenceFiche,
  urlValide,
} from "./regles.ts";

/** Erreur à montrer telle quelle à la personne (message clair, en français). */
export class ErreurPowerBrain extends Error {}

/** Connexion : e-mail + mot de passe (serveur local), ou jeton d'accès déjà obtenu (connecteur en ligne). */
export type Config = { url: string; cle: string } & ({ email: string; motDePasse: string } | { jeton: string });

type Profil = { id: string; role: "admin" | "membre"; idOrganisation: number | null; idEquipe: number | null; nom: string };
type Equipe = { id: number; nom: string };
export type Fiche = {
  id: number;
  titre: string;
  contenu: string;
  tags: string[];
  idEquipe: number;
  equipe: string;
  source: string;
  urlSource: string | null;
  creeLe: string;
};

type LigneFiche = {
  id_fiche: number;
  titre: string;
  contenu: string | null;
  tags: string[] | null;
  id_equipe: number;
  source: string;
  url_source: string | null;
  created_at: string;
};
const COLONNES = "id_fiche, titre, contenu, tags, id_equipe, source, url_source, created_at";

export class PowerBrain {
  private supabase: SupabaseClient;
  private config: Config;
  private profil: Profil | null = null;

  constructor(config: Config) {
    const complet = "jeton" in config ? Boolean(config.jeton) : Boolean(config.email && config.motDePasse);
    if (!config.url || !config.cle || !complet) {
      throw new ErreurPowerBrain(
        "Configuration incomplète : il faut SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, POWERBRAIN_EMAIL et POWERBRAIN_PASSWORD (fichier mcp-server/.env).",
      );
    }
    if (!cleAutorisee(config.cle)) {
      throw new ErreurPowerBrain("Clé refusée : le serveur MCP n'accepte que la clé PUBLIQUE de Supabase, jamais une clé secrète.");
    }
    this.config = config;
    this.supabase =
      "jeton" in config
        ? // Connecteur en ligne : chaque requête part avec le jeton de la personne (la RLS lit auth.uid() dedans).
          createClient(config.url, config.cle, {
            global: { headers: { Authorization: `Bearer ${config.jeton}` } },
            auth: { persistSession: false, autoRefreshToken: false },
          })
        : createClient(config.url, config.cle, { auth: { persistSession: false, autoRefreshToken: true } });
  }

  /** Qui est connecté : jeton vérifié (signature et date) ou connexion par mot de passe, une seule fois. */
  private async idPersonne(): Promise<string> {
    if ("jeton" in this.config) {
      const { data, error } = await this.supabase.auth.getClaims(this.config.jeton);
      if (error || !data?.claims?.sub) throw new ErreurPowerBrain("Jeton PowerBrain invalide ou expiré : reconnecte le connecteur.");
      return data.claims.sub;
    }
    const { data, error } = await this.supabase.auth.signInWithPassword({ email: this.config.email, password: this.config.motDePasse });
    if (error || !data.user) throw new ErreurPowerBrain("Connexion à PowerBrain impossible : vérifie l'e-mail et le mot de passe du fichier .env.");
    return data.user.id;
  }

  /** Le profil de la personne connectée (rôle et équipe lus en base, jamais dans le jeton). */
  async moi(): Promise<Profil> {
    if (this.profil) return this.profil;
    const id = await this.idPersonne();
    const { data: p, error: e2 } = await this.supabase
      .from("profiles")
      .select("id, role, id_organisation, id_equipe, firstname, lastname, email")
      .eq("id", id)
      .single();
    if (e2 || !p) throw new ErreurPowerBrain("Profil PowerBrain illisible.");
    if (!p.id_organisation) throw new ErreurPowerBrain("Ce compte n'appartient encore à aucune organisation PowerBrain.");
    const nom = `${p.firstname ?? ""} ${p.lastname ?? ""}`.trim() || p.email;
    this.profil = { id: p.id, role: p.role, idOrganisation: p.id_organisation, idEquipe: p.id_equipe, nom };
    return this.profil;
  }

  /** Les équipes visibles (RLS) : la sienne pour un membre, toutes celles de l'organisation pour l'admin. */
  private async equipes(): Promise<Equipe[]> {
    await this.moi();
    const { data, error } = await this.supabase.from("equipes").select("id_equipe, nom").order("nom");
    if (error) throw new ErreurPowerBrain("Équipes illisibles : " + error.message);
    return (data ?? []).map((e) => ({ id: e.id_equipe, nom: e.nom }));
  }

  /** Toutes les fiches visibles (RLS), par pages de 1 000. */
  private async fiches(filtre?: { tag?: string; idEquipe?: number }): Promise<Fiche[]> {
    const equipes = await this.equipes();
    const nomEquipe = new Map(equipes.map((e) => [e.id, e.nom]));
    const out: Fiche[] = [];
    for (let de = 0; ; de += 1000) {
      let q = this.supabase.from("fiches").select(COLONNES).order("created_at", { ascending: false }).range(de, de + 999);
      if (filtre?.tag) q = q.contains("tags", [filtre.tag]);
      if (filtre?.idEquipe) q = q.eq("id_equipe", filtre.idEquipe);
      const { data, error } = await q;
      if (error) throw new ErreurPowerBrain("Fiches illisibles : " + error.message);
      for (const l of (data ?? []) as LigneFiche[]) out.push(versFiche(l, nomEquipe.get(l.id_equipe) ?? "?"));
      if (!data || data.length < 1000) return out;
    }
  }

  /** Une fiche visible, par numéro ou par titre. Introuvable (ou pas le droit) : message clair. */
  async trouverFiche(reference: string | number): Promise<Fiche> {
    const ref = referenceFiche(reference);
    if ("id" in ref) {
      const equipes = await this.equipes();
      const { data, error } = await this.supabase.from("fiches").select(COLONNES).eq("id_fiche", ref.id).maybeSingle();
      if (error) throw new ErreurPowerBrain("Fiche illisible : " + error.message);
      // La RLS ne renvoie rien pour une fiche d'une autre équipe : même message qu'une fiche qui n'existe pas.
      if (!data) throw new ErreurPowerBrain(`Fiche introuvable : aucune fiche n°${ref.id} dans les fiches que tu peux voir.`);
      const l = data as LigneFiche;
      return versFiche(l, equipes.find((e) => e.id === l.id_equipe)?.nom ?? "?");
    }
    if (!ref.titre) throw new ErreurPowerBrain("Indique le numéro ou le titre de la fiche.");
    const memes = (await this.fiches()).filter((f) => memeTitre(f.titre, ref.titre));
    if (!memes.length) throw new ErreurPowerBrain(`Fiche introuvable : aucune fiche « ${ref.titre} » dans les fiches que tu peux voir.`);
    if (memes.length > 1) {
      throw new ErreurPowerBrain(
        `Plusieurs fiches s'appellent « ${ref.titre} » : ${memes.map((f) => `n°${f.id} (équipe ${f.equipe})`).join(", ")}. Précise le numéro.`,
      );
    }
    return memes[0];
  }

  /* ---------------- Les outils ---------------- */

  async rechercher(texte: string, tag?: string) {
    const t = tag ? nettoyerTags([tag])[0] : undefined;
    const trouvees = (await this.fiches({ tag: t })).filter((f) => correspond(f, texte));
    return {
      total: trouvees.length,
      fiches: trouvees.slice(0, 25).map((f) => ({ id: f.id, titre: f.titre, equipe: f.equipe, tags: f.tags, extrait: extrait(f.contenu, texte) })),
    };
  }

  async lire(reference: string | number) {
    const fiche = await this.trouverFiche(reference);
    const { data: liens, error } = await this.supabase
      .from("liens")
      .select("fiche_1, fiche_2")
      .or(`fiche_1.eq.${fiche.id},fiche_2.eq.${fiche.id}`);
    if (error) throw new ErreurPowerBrain("Liens illisibles : " + error.message);
    const ids = (liens ?? []).map((l) => (l.fiche_1 === fiche.id ? l.fiche_2 : l.fiche_1));
    let reliees: { id: number; titre: string }[] = [];
    if (ids.length) {
      const { data } = await this.supabase.from("fiches").select("id_fiche, titre").in("id_fiche", ids).order("titre");
      reliees = (data ?? []).map((f) => ({ id: f.id_fiche, titre: f.titre }));
    }
    return { ...fiche, reliees };
  }

  async creer(entree: { titre: string; contenu: string; tags?: string[]; urlSource?: string; equipe?: string }) {
    const moi = await this.moi();
    const titre = entree.titre.trim();
    if (!titre) throw new ErreurPowerBrain("Le titre est obligatoire.");
    if (titre.length > LIMITES.titre) throw new ErreurPowerBrain(`Le titre fait ${LIMITES.titre} caractères au maximum.`);
    const contenu = entree.contenu ?? "";
    if (contenu.length > LIMITES.contenu) throw new ErreurPowerBrain(`Le contenu fait ${LIMITES.contenu.toLocaleString("fr-FR")} caractères au maximum.`);
    const tags = nettoyerTags(entree.tags ?? []);
    if (tags.length > LIMITES.tags) throw new ErreurPowerBrain(`${LIMITES.tags} tags au maximum.`);
    if (tags.some((t) => t.length > LIMITES.tag)) throw new ErreurPowerBrain(`Un tag fait ${LIMITES.tag} caractères au maximum.`);
    const url = (entree.urlSource ?? "").trim();
    if (url && (!urlValide(url) || url.length > LIMITES.url)) throw new ErreurPowerBrain("url_source doit être une adresse web (http:// ou https://).");

    // L'équipe : celle de la personne ; seul l'admin peut en choisir une autre de son organisation.
    const equipes = await this.equipes();
    let equipe = equipes.find((e) => e.id === moi.idEquipe) ?? null;
    if (entree.equipe && entree.equipe.trim()) {
      const demandee = equipes.find((e) => memeTitre(e.nom, entree.equipe!) || String(e.id) === entree.equipe!.trim());
      if (moi.role !== "admin" && (!demandee || demandee.id !== moi.idEquipe)) {
        throw new ErreurPowerBrain("Seul un admin peut créer une fiche dans une autre équipe que la sienne.");
      }
      if (!demandee) throw new ErreurPowerBrain(`Équipe introuvable : « ${entree.equipe} ». Équipes possibles : ${equipes.map((e) => e.nom).join(", ")}.`);
      equipe = demandee;
    }
    if (!equipe) throw new ErreurPowerBrain("Tu n'as pas encore d'équipe : demande à un admin de t'en attribuer une.");

    // Titre unique dans l'équipe (sans tenir compte des majuscules), comme dans l'application.
    const deja = (await this.fiches({ idEquipe: equipe.id })).find((f) => memeTitre(f.titre, titre));
    if (deja) throw new ErreurPowerBrain(`Titre déjà pris : la fiche « ${deja.titre} » (n°${deja.id}) existe déjà dans l'équipe ${equipe.nom}.`);

    const { data, error } = await this.supabase
      .from("fiches")
      .insert({ titre, contenu, tags, url_source: url || null, source: "collé", id_equipe: equipe.id, id_auteur: moi.id })
      .select(COLONNES)
      .single();
    if (error) {
      if (error.code === "23505") throw new ErreurPowerBrain(`Titre déjà pris : une fiche « ${titre} » existe déjà dans l'équipe ${equipe.nom}.`);
      if (error.code === "42501") throw new ErreurPowerBrain(`Tu n'as pas le droit de créer une fiche dans l'équipe ${equipe.nom}.`);
      throw new ErreurPowerBrain("La fiche n'a pas pu être créée : " + error.message);
    }
    return versFiche(data as LigneFiche, equipe.nom);
  }

  async relier(a: string | number, b: string | number) {
    const [fa, fb] = [await this.trouverFiche(a), await this.trouverFiche(b)];
    if (fa.id === fb.id) throw new ErreurPowerBrain("Une fiche ne peut pas être reliée à elle-même.");
    if (fa.idEquipe !== fb.idEquipe) {
      throw new ErreurPowerBrain(
        `Équipes différentes : « ${fa.titre} » est dans ${fa.equipe} et « ${fb.titre} » dans ${fb.equipe}. Seules les fiches d'une même équipe peuvent être reliées.`,
      );
    }
    const { error } = await this.supabase.from("liens").insert(ordreLien(fa.id, fb.id));
    if (error) {
      if (error.code === "23505") throw new ErreurPowerBrain(`« ${fa.titre} » et « ${fb.titre} » sont déjà reliées.`);
      if (error.code === "42501") throw new ErreurPowerBrain("Tu n'as pas le droit de relier ces fiches.");
      throw new ErreurPowerBrain("Le lien n'a pas pu être créé : " + error.message);
    }
    return { a: { id: fa.id, titre: fa.titre }, b: { id: fb.id, titre: fb.titre }, equipe: fa.equipe };
  }
  /** Modifier une fiche : titre, contenu, tags, url_source. L'équipe et l'auteur ne changent jamais (droits par colonne). */
  async modifier(reference: string | number, champs: { titre?: string; contenu?: string; tags?: string[]; urlSource?: string }) {
    const fiche = await this.trouverFiche(reference);
    const maj: Record<string, unknown> = {};
    if (champs.titre !== undefined) {
      const titre = champs.titre.trim();
      if (!titre) throw new ErreurPowerBrain("Le titre est obligatoire.");
      if (titre.length > LIMITES.titre) throw new ErreurPowerBrain(`Le titre fait ${LIMITES.titre} caractères au maximum.`);
      const deja = (await this.fiches({ idEquipe: fiche.idEquipe })).find((f) => f.id !== fiche.id && memeTitre(f.titre, titre));
      if (deja) throw new ErreurPowerBrain(`Titre déjà pris : la fiche « ${deja.titre} » (n°${deja.id}) existe déjà dans l'équipe ${fiche.equipe}.`);
      maj.titre = titre;
    }
    if (champs.contenu !== undefined) {
      if (champs.contenu.length > LIMITES.contenu) throw new ErreurPowerBrain(`Le contenu fait ${LIMITES.contenu.toLocaleString("fr-FR")} caractères au maximum.`);
      maj.contenu = champs.contenu;
    }
    if (champs.tags !== undefined) {
      const tags = nettoyerTags(champs.tags);
      if (tags.length > LIMITES.tags) throw new ErreurPowerBrain(`${LIMITES.tags} tags au maximum.`);
      if (tags.some((t) => t.length > LIMITES.tag)) throw new ErreurPowerBrain(`Un tag fait ${LIMITES.tag} caractères au maximum.`);
      maj.tags = tags;
    }
    if (champs.urlSource !== undefined) {
      const url = champs.urlSource.trim();
      if (url && (!urlValide(url) || url.length > LIMITES.url)) throw new ErreurPowerBrain("url_source doit être une adresse web (http:// ou https://), ou vide pour l'enlever.");
      maj.url_source = url || null;
    }
    if (!Object.keys(maj).length) throw new ErreurPowerBrain("Rien à modifier : indique au moins le titre, le contenu, les tags ou l'url_source.");

    const { error, count } = await this.supabase.from("fiches").update(maj, { count: "exact" }).eq("id_fiche", fiche.id);
    if (error) {
      if (error.code === "23505") throw new ErreurPowerBrain(`Titre déjà pris dans l'équipe ${fiche.equipe}.`);
      throw new ErreurPowerBrain("La fiche n'a pas pu être modifiée : " + error.message);
    }
    // Refus silencieux de la RLS : 0 ligne modifiée.
    if (!count) throw new ErreurPowerBrain(`Tu n'as pas le droit de modifier la fiche « ${fiche.titre} ».`);
    return this.trouverFiche(fiche.id);
  }

  /**
   * Supprimer une fiche (DÉFINITIF, ses liens partent avec elle). Garde-fou : le titre exact doit être recopié.
   * Droits : l'auteur de la fiche, ou l'admin de l'organisation (policy de suppression, migration 0007).
   */
  async supprimer(reference: string | number, titreConfirme: string) {
    const fiche = await this.trouverFiche(reference);
    if (!memeTitre(titreConfirme ?? "", fiche.titre)) {
      throw new ErreurPowerBrain(
        `Suppression non confirmée : recopie exactement le titre de la fiche (« ${fiche.titre} ») après avoir demandé l'accord de la personne. La suppression est définitive.`,
      );
    }
    const { error, count } = await this.supabase.from("fiches").delete({ count: "exact" }).eq("id_fiche", fiche.id);
    if (error) throw new ErreurPowerBrain("La fiche n'a pas pu être supprimée : " + error.message);
    if (!count) throw new ErreurPowerBrain("Seul l'auteur de la fiche ou un admin peut la supprimer.");
    return { id: fiche.id, titre: fiche.titre, equipe: fiche.equipe };
  }

  /** Créer une équipe : admin seulement (vérifié par la fonction creer_equipe en base, migration 0006). */
  async creerEquipe(nom: string) {
    await this.moi();
    const { data, error } = await this.supabase.rpc("creer_equipe", { p_nom: nom });
    // Messages de la base, déjà en français : « Réservé aux admins… », « nom obligatoire », « existe déjà »…
    if (error) throw new ErreurPowerBrain(error.message);
    return { id: data as number, nom: nom.trim() };
  }

}

function versFiche(l: LigneFiche, equipe: string): Fiche {
  return {
    id: l.id_fiche,
    titre: l.titre,
    contenu: l.contenu ?? "",
    tags: l.tags ?? [],
    idEquipe: l.id_equipe,
    equipe,
    source: l.source,
    urlSource: l.url_source,
    creeLe: l.created_at.slice(0, 10),
  };
}
