-- =============================================================================
-- PowerBrain — migration 0001 : schéma initial
-- Source : docs/modele.md (modèle fait à la main par Maimunah).
-- À lancer à la main dans le SQL Editor de Supabase, sur une base vide.
-- Pas de RLS ici : elle sera posée à l'étape « Sécuriser » (migration suivante).
--
-- Correspondance avec docs/modele.md (noms en minuscules, sans espace, au singulier) :
--   Organisations.Id_Organisation  -> organisations.id_organisation
--   Equipes.Id_Equipe              -> equipes.id_equipe
--   Utilisateurs / Profil          -> profiles (structure « profiles » du cours) :
--     ID_Utilisateurs -> id, Prénom -> firstname, Nom -> lastname, Mail -> email,
--     Avatar -> avatar_url, Role -> role, ID_Equipe -> id_equipe, ID_Organisations -> id_organisation
--   Fiches.ID_Fiches -> fiches.id_fiche, Fiches.Id_auteurs -> fiches.id_auteur
--   Liens.ID_Lien -> liens.id_lien, « Fiche 1 » -> fiche_1, « Fiche 2 » -> fiche_2
--   Type « Number » -> bigint (généré automatiquement) ; « texte » -> text ;
--   « liste texte » -> text[] ; « timestamptz » -> timestamptz.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. ORGANISATIONS
-- -----------------------------------------------------------------------------
create table public.organisations (
  id_organisation bigint generated always as identity primary key,
  nom             text        not null,
  created_at      timestamptz not null default now()
);


-- -----------------------------------------------------------------------------
-- 2. EQUIPES  (une organisation a plusieurs équipes)
-- -----------------------------------------------------------------------------
create table public.equipes (
  id_equipe       bigint generated always as identity primary key,
  nom             text   not null,
  id_organisation bigint not null references public.organisations (id_organisation),

  -- Règle 2 (nom unique dans l'organisation, sans tenir compte des majuscules) : voir l'index juste après la table

  -- Sert à la règle 6 (voir profiles) : permet de vérifier « cette équipe est bien dans cette organisation »
  constraint equipes_equipe_organisation_unique unique (id_equipe, id_organisation)
);

-- Règle 2 : nom d'équipe unique dans une organisation, SANS tenir compte des majuscules
-- (« Marketing » et « marketing » sont considérés comme le même nom).
-- Une contrainte UNIQUE ne sait pas comparer des noms en minuscules : on utilise un index unique sur lower(nom).
create unique index equipes_nom_unique_par_organisation
  on public.equipes (id_organisation, lower(nom));


-- -----------------------------------------------------------------------------
-- 3. PROFILES  (« Utilisateurs / Profil » du modèle, structure profiles du cours)
--    Une ligne par compte : id = l'id du compte de connexion (auth.users).
-- -----------------------------------------------------------------------------
create table public.profiles (
  id              uuid        primary key references auth.users (id) on delete cascade,
  firstname       text,
  lastname        text,
  email           text        not null unique,
  avatar_url      text,
  -- Règle 7 : role = admin ou membre, membre par défaut
  role            text        not null default 'membre'
                              constraint profiles_role_valeurs check (role in ('admin', 'membre')),
  created_at      timestamptz not null default now(),
  id_equipe       bigint      references public.equipes (id_equipe),
  id_organisation bigint      references public.organisations (id_organisation),

  -- Règle 6 : l'équipe d'un utilisateur appartient bien à son organisation
  constraint profiles_equipe_dans_son_organisation
    foreign key (id_equipe, id_organisation)
    references public.equipes (id_equipe, id_organisation),

  -- Règle 6 (suite) : on ne peut pas avoir une équipe sans organisation
  constraint profiles_equipe_avec_organisation
    check (id_equipe is null or id_organisation is not null)
);


-- -----------------------------------------------------------------------------
-- 4. FICHES  (une équipe a plusieurs fiches ; un utilisateur écrit plusieurs fiches)
-- -----------------------------------------------------------------------------
create table public.fiches (
  id_fiche   bigint generated always as identity primary key,
  titre      text        not null,
  contenu    text,
  tags       text[],
  id_equipe  bigint      not null references public.equipes (id_equipe),
  id_auteur  uuid        not null references public.profiles (id),
  -- Règle 8 : valeurs possibles de source
  source     text        not null
                         constraint fiches_source_valeurs check (source in ('main', 'dictée', 'collé', 'vidéo')),
  url_source text,
  created_at timestamptz not null default now()
);

-- Règle 1 : titre unique dans une équipe, SANS tenir compte des majuscules
-- (« Roadmap T1 » et « roadmap t1 » sont considérés comme le même titre).
-- Cet index sert aussi aux recherches des fiches d'une équipe.
create unique index fiches_titre_unique_par_equipe
  on public.fiches (id_equipe, lower(titre));


-- -----------------------------------------------------------------------------
-- 5. LIENS  (table de jonction : une fiche est reliée à plusieurs fiches)
-- -----------------------------------------------------------------------------
create table public.liens (
  id_lien    bigint generated always as identity primary key,
  -- Règle 10 : si une fiche est supprimée, ses liens partent avec elle (en Fiche 1 comme en Fiche 2)
  fiche_1    bigint      not null references public.fiches (id_fiche) on delete cascade,
  fiche_2    bigint      not null references public.fiches (id_fiche) on delete cascade,
  created_at timestamptz not null default now(),

  -- Règle 3 : un même couple de fiches n'existe qu'une fois
  constraint liens_couple_unique unique (fiche_1, fiche_2),

  -- Règles 4 et 9 : fiche_1 < fiche_2 (le plus petit id en premier).
  -- Ça interdit aussi de relier une fiche à elle-même (fiche_1 = fiche_2).
  constraint liens_fiche1_inferieure_fiche2 check (fiche_1 < fiche_2)
);


-- -----------------------------------------------------------------------------
-- 6. RÈGLE 5 : les deux fiches d'un lien sont dans la même équipe
--    Une contrainte CHECK ne peut pas lire une autre table : on utilise un trigger.
-- -----------------------------------------------------------------------------
create function public.check_lien_meme_equipe()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  equipe_1 bigint;
  equipe_2 bigint;
begin
  select id_equipe into equipe_1 from public.fiches where id_fiche = new.fiche_1;
  select id_equipe into equipe_2 from public.fiches where id_fiche = new.fiche_2;

  if equipe_1 is distinct from equipe_2 then
    raise exception 'Les deux fiches d''un lien doivent appartenir à la même équipe.';
  end if;

  return new;
end;
$$;

create trigger liens_meme_equipe
  before insert or update on public.liens
  for each row execute function public.check_lien_meme_equipe();


-- -----------------------------------------------------------------------------
-- 7. INSCRIPTION : créer automatiquement la ligne profiles (trigger du cours)
--    À chaque nouveau compte dans auth.users, une ligne est ajoutée dans profiles,
--    avec le rôle « membre » par défaut, sans organisation ni équipe.
--    Prénom et nom viennent des métadonnées envoyées à l'inscription (facultatifs).
-- -----------------------------------------------------------------------------
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, firstname, lastname, avatar_url)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data ->> 'firstname',
    new.raw_user_meta_data ->> 'lastname',
    new.raw_user_meta_data ->> 'avatar_url'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();


-- -----------------------------------------------------------------------------
-- 8. INDEX sur les clés étrangères non couvertes
--    (rend les recherches et les suppressions en cascade rapides ; ne change aucune règle)
-- -----------------------------------------------------------------------------
create index profiles_id_equipe_idx       on public.profiles (id_equipe);
create index profiles_id_organisation_idx on public.profiles (id_organisation);
create index fiches_id_auteur_idx         on public.fiches (id_auteur);
create index liens_fiche_2_idx            on public.liens (fiche_2);
