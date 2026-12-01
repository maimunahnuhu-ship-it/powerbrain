-- =============================================================================
-- PowerBrain — migration 0007 : sécurité (RLS) — étape « Sécuriser »
-- À lancer à la main dans le SQL Editor de Supabase, APRÈS 0006.
-- Référence : docs/securite.md (tableau « qui peut faire quoi » validé par Maimunah).
--
-- Principe : on active la RLS sur les 5 tables. Tout est alors FERMÉ.
-- Puis on ouvre une porte (policy) par action autorisée dans le tableau. Tout le reste est refusé.
--
-- Rappels :
--   - USING      = quelles lignes existantes la personne peut voir / modifier / supprimer ;
--   - WITH CHECK = ce que la personne a le droit d'écrire (nouvelle ligne ou ligne modifiée).
--   - Le rôle et l'équipe sont TOUJOURS lus dans profiles avec (select auth.uid()),
--     jamais dans le jeton (JWT) ni envoyés par le navigateur.
--   - Les colonnes modifiables restent limitées par les GRANT des migrations 0003 et 0004 :
--     prénom et nom pour profiles ; titre, contenu, tags, source, url_source pour fiches.
--     Impossible donc de changer son rôle, son équipe, ou l'équipe / l'auteur d'une fiche.
--   - Les actions d'admin (équipes, membres, rôles) et la création d'organisation passent par les
--     fonctions « security definer » des migrations 0002 et 0006, qui vérifient elles-mêmes le rôle admin.
--     Aucune policy n'ouvre donc l'écriture directe dans organisations, equipes, ni le rôle des profils.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. FONCTIONS D'AIDE
--    Elles lisent le profil de la personne connectée. « security definer » : elles lisent profiles
--    sans repasser par sa RLS (sinon la policy de profiles s'appellerait elle-même à l'infini).
--    Elles ne renvoient QUE des informations sur la personne connectée.
--    Dans les policies, on les écrit « (select public.xxx()) » : Postgres les calcule une seule fois
--    par requête, et pas une fois par ligne.
-- -----------------------------------------------------------------------------

-- L'organisation de la personne connectée (null si elle n'en a pas).
create function public.mon_organisation()
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select id_organisation from public.profiles where id = (select auth.uid());
$$;

-- L'équipe de la personne connectée (null si elle n'en a pas).
create function public.mon_equipe()
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select id_equipe from public.profiles where id = (select auth.uid());
$$;

-- La personne connectée est-elle admin d'une organisation ?
create function public.est_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select role = 'admin' and id_organisation is not null from public.profiles where id = (select auth.uid())),
    false
  );
$$;

-- Les équipes dont la personne connectée voit les fiches :
--   un membre → la sienne ; un admin → toutes celles de son organisation.
create function public.equipes_visibles()
returns setof bigint
language sql
stable
security definer
set search_path = ''
as $$
  select e.id_equipe
  from public.equipes e
  join public.profiles p on p.id = (select auth.uid())
  where e.id_equipe = p.id_equipe
     or (p.role = 'admin' and p.id_organisation is not null and e.id_organisation = p.id_organisation);
$$;

revoke execute on function public.mon_organisation() from public, anon;
revoke execute on function public.mon_equipe()       from public, anon;
revoke execute on function public.est_admin()        from public, anon;
revoke execute on function public.equipes_visibles() from public, anon;
grant execute on function public.mon_organisation() to authenticated;
grant execute on function public.mon_equipe()       to authenticated;
grant execute on function public.est_admin()        to authenticated;
grant execute on function public.equipes_visibles() to authenticated;


-- -----------------------------------------------------------------------------
-- 2. ACTIVER LA RLS SUR LES 5 TABLES (tout est fermé à partir d'ici)
--    Et rien pour « anon » (visiteur non connecté) : on retire tout droit, par sécurité.
-- -----------------------------------------------------------------------------
alter table public.organisations enable row level security;
alter table public.equipes       enable row level security;
alter table public.profiles      enable row level security;
alter table public.fiches        enable row level security;
alter table public.liens         enable row level security;

revoke all on public.organisations, public.equipes, public.profiles, public.fiches, public.liens from anon;


-- -----------------------------------------------------------------------------
-- 3. ORGANISATIONS
--    Voir son nom : membre et admin de CETTE organisation. Autre organisation : rien.
--    Créer : seulement via creer_organisation (0002). Renommer : pas d'écran dans le MVP,
--    donc aucun droit de modification (voir docs/securite.md, « Limites connues »).
-- -----------------------------------------------------------------------------
create policy "organisations : voir la sienne"
  on public.organisations for select
  to authenticated
  using (id_organisation = (select public.mon_organisation()));


-- -----------------------------------------------------------------------------
-- 4. ÉQUIPES
--    Voir : un membre voit la sienne, un admin toutes celles de son organisation.
--    Créer, renommer, supprimer : seulement via les fonctions admin (0006).
-- -----------------------------------------------------------------------------
create policy "equipes : voir celles autorisées"
  on public.equipes for select
  to authenticated
  using (id_equipe in (select public.equipes_visibles()));


-- -----------------------------------------------------------------------------
-- 5. PROFILS
--    Voir : son propre profil ;
--           l'admin voit toute son organisation ;
--           tout le monde voit les auteurs des fiches qu'il peut voir
--           (la sous-requête sur fiches passe elle-même par la RLS de fiches).
--    Modifier : seulement son propre profil (et seulement prénom et nom, grâce au GRANT de 0003).
--    Rôle, équipe, ajout et retrait de membres : seulement via les fonctions admin (0006).
-- -----------------------------------------------------------------------------
create policy "profils : voir le sien, son orga (admin), les auteurs"
  on public.profiles for select
  to authenticated
  using (
    id = (select auth.uid())
    or ((select public.est_admin()) and id_organisation = (select public.mon_organisation()))
    or exists (select 1 from public.fiches f where f.id_auteur = profiles.id)
  );

create policy "profils : modifier le sien"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));


-- -----------------------------------------------------------------------------
-- 6. FICHES
--    Voir, modifier : les fiches des équipes visibles (membre : son équipe ; admin : toutes).
--    Créer : dans une équipe visible, et toujours en son propre nom (id_auteur = soi).
--           → un membre ne crée que dans son équipe ; seul l'admin peut dupliquer vers une autre équipe.
--    Supprimer : l'admin toutes celles de son organisation ; un membre seulement les siennes (dans son équipe).
--    Changer l'équipe ou l'auteur : personne (pas de GRANT sur ces colonnes, migration 0004).
-- -----------------------------------------------------------------------------
create policy "fiches : voir celles des équipes visibles"
  on public.fiches for select
  to authenticated
  using (id_equipe in (select public.equipes_visibles()));

create policy "fiches : créer dans une équipe visible, en son nom"
  on public.fiches for insert
  to authenticated
  with check (
    id_auteur = (select auth.uid())
    and id_equipe in (select public.equipes_visibles())
  );

create policy "fiches : modifier celles des équipes visibles"
  on public.fiches for update
  to authenticated
  using (id_equipe in (select public.equipes_visibles()))
  with check (id_equipe in (select public.equipes_visibles()));

create policy "fiches : supprimer les siennes (membre) ou toutes (admin)"
  on public.fiches for delete
  to authenticated
  using (
    id_equipe in (select public.equipes_visibles())
    and ((select public.est_admin()) or id_auteur = (select auth.uid()))
  );


-- -----------------------------------------------------------------------------
-- 7. LIENS
--    Les deux fiches d'un lien sont toujours dans la même équipe (trigger liens_meme_equipe, 0001) :
--    personne ne peut relier deux équipes différentes.
--    Voir, créer, retirer : seulement si les fiches sont dans une équipe visible.
--    Modifier : personne (pas de GRANT update ; on retire puis on recrée).
--    Quand une fiche est supprimée, ses liens partent avec elle (cascade faite par la base).
-- -----------------------------------------------------------------------------
create policy "liens : voir ceux des équipes visibles"
  on public.liens for select
  to authenticated
  using (
    exists (
      select 1 from public.fiches f
      where f.id_fiche = liens.fiche_1
        and f.id_equipe in (select public.equipes_visibles())
    )
  );

create policy "liens : créer entre deux fiches d'une équipe visible"
  on public.liens for insert
  to authenticated
  with check (
    exists (
      select 1 from public.fiches f
      where f.id_fiche = liens.fiche_1
        and f.id_equipe in (select public.equipes_visibles())
    )
    and exists (
      select 1 from public.fiches f
      where f.id_fiche = liens.fiche_2
        and f.id_equipe in (select public.equipes_visibles())
    )
  );

create policy "liens : retirer ceux des équipes visibles"
  on public.liens for delete
  to authenticated
  using (
    exists (
      select 1 from public.fiches f
      where f.id_fiche = liens.fiche_1
        and f.id_equipe in (select public.equipes_visibles())
    )
  );
