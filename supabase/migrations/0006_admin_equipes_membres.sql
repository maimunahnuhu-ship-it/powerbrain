-- =============================================================================
-- PowerBrain — migration 0006 : administration des équipes et des membres (Lot 5)
-- À lancer à la main dans le SQL Editor de Supabase, APRÈS 0005.
--
-- Toutes les actions d'admin passent par des fonctions de la base (comme creer_organisation, 0002) :
--   - chaque fonction vérifie elle-même que la personne connectée (auth.uid()) est admin,
--     en lisant son rôle dans profiles : jamais un rôle envoyé par le navigateur ;
--   - les règles sont appliquées ici, en une seule action (tout ou rien) ;
--   - « security definer » : la fonction agit avec les droits du propriétaire des tables. Un membre
--     n'a donc aucun droit direct d'écrire dans equipes ni de changer un rôle, même plus tard avec la RLS.
--
-- En cas de refus, la fonction lève une erreur avec un message en français et un code court
-- (dans « hint ») que l'application traduit : pas_admin, nom_vide, nom_long, nom_pris, equipe_introuvable,
-- derniere_equipe, equipe_non_vide, compte_introuvable, deja_membre, autre_organisation,
-- membre_introuvable, role_invalide, son_propre_role, dernier_admin.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 0. Vérification commune : la personne connectée est-elle admin ? Renvoie son organisation.
-- -----------------------------------------------------------------------------
create function public.organisation_si_admin()
returns bigint
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_org  bigint;
  v_role text;
begin
  select id_organisation, role into v_org, v_role from public.profiles where id = auth.uid();
  if v_org is null or v_role is distinct from 'admin' then
    raise exception using message = 'Réservé aux admins de l''organisation.', hint = 'pas_admin';
  end if;
  return v_org;
end;
$$;


-- -----------------------------------------------------------------------------
-- 1. ÉQUIPES
-- -----------------------------------------------------------------------------

-- Créer une équipe : nom obligatoire, unique dans l'organisation (sans tenir compte des majuscules).
create function public.creer_equipe(p_nom text)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_org bigint := public.organisation_si_admin();
  v_nom text   := btrim(coalesce(p_nom, ''));
  v_id  bigint;
begin
  if v_nom = '' then
    raise exception using message = 'Le nom de l''équipe est obligatoire.', hint = 'nom_vide';
  end if;
  if length(v_nom) > 60 then
    raise exception using message = 'Le nom de l''équipe fait 60 caractères au maximum.', hint = 'nom_long';
  end if;
  begin
    insert into public.equipes (nom, id_organisation) values (v_nom, v_org) returning id_equipe into v_id;
  exception when unique_violation then
    raise exception using message = format('Une équipe « %s » existe déjà dans l''organisation.', v_nom), hint = 'nom_pris';
  end;
  return v_id;
end;
$$;

-- Renommer une équipe (y compris « Mon équipe »), même règle de nom unique.
create function public.renommer_equipe(p_equipe bigint, p_nom text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_org bigint := public.organisation_si_admin();
  v_nom text   := btrim(coalesce(p_nom, ''));
begin
  if v_nom = '' then
    raise exception using message = 'Le nom de l''équipe est obligatoire.', hint = 'nom_vide';
  end if;
  if length(v_nom) > 60 then
    raise exception using message = 'Le nom de l''équipe fait 60 caractères au maximum.', hint = 'nom_long';
  end if;
  begin
    update public.equipes set nom = v_nom where id_equipe = p_equipe and id_organisation = v_org;
  exception when unique_violation then
    raise exception using message = format('Une équipe « %s » existe déjà dans l''organisation.', v_nom), hint = 'nom_pris';
  end;
  if not found then
    raise exception using message = 'Équipe introuvable dans ton organisation.', hint = 'equipe_introuvable';
  end if;
end;
$$;

-- Supprimer une équipe : refusé si elle a des fiches ou des membres, ou si c'est la dernière de l'organisation.
create function public.supprimer_equipe(p_equipe bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_org     bigint := public.organisation_si_admin();
  v_nom     text;
  v_equipes int;
  v_fiches  int;
  v_membres int;
begin
  -- Verrouille les équipes de l'organisation : deux suppressions en même temps ne peuvent pas vider l'organisation.
  perform 1 from public.equipes where id_organisation = v_org for update;

  select nom into v_nom from public.equipes where id_equipe = p_equipe and id_organisation = v_org;
  if not found then
    raise exception using message = 'Équipe introuvable dans ton organisation.', hint = 'equipe_introuvable';
  end if;

  select count(*) into v_equipes from public.equipes where id_organisation = v_org;
  if v_equipes <= 1 then
    raise exception using message = format('« %s » est la dernière équipe de l''organisation : elle ne peut pas être supprimée.', v_nom),
      hint = 'derniere_equipe';
  end if;

  select count(*) into v_fiches from public.fiches where id_equipe = p_equipe;
  select count(*) into v_membres from public.profiles where id_equipe = p_equipe;
  if v_fiches > 0 or v_membres > 0 then
    raise exception using
      message = format('L''équipe « %s » contient encore %s fiche(s) et %s membre(s).', v_nom, v_fiches, v_membres),
      detail  = format('%s;%s', v_fiches, v_membres),
      hint    = 'equipe_non_vide';
  end if;

  begin
    delete from public.equipes where id_equipe = p_equipe and id_organisation = v_org;
  exception when foreign_key_violation then
    -- Quelqu'un a été ajouté à l'équipe entre-temps
    raise exception using message = format('L''équipe « %s » n''est plus vide.', v_nom), hint = 'equipe_non_vide';
  end;
end;
$$;


-- -----------------------------------------------------------------------------
-- 2. MEMBRES
-- -----------------------------------------------------------------------------

-- Ajouter une personne par son e-mail, dans une équipe de l'organisation. Elle arrive avec le rôle membre.
create function public.ajouter_membre(p_email text, p_equipe bigint)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_org     bigint := public.organisation_si_admin();
  v_id      uuid;
  v_son_org bigint;
begin
  if not exists (select 1 from public.equipes where id_equipe = p_equipe and id_organisation = v_org) then
    raise exception using message = 'Choisis une équipe de ton organisation.', hint = 'equipe_introuvable';
  end if;

  select id, id_organisation into v_id, v_son_org
    from public.profiles
    where lower(email) = lower(btrim(coalesce(p_email, '')))
    for update;
  if not found then
    raise exception using message = 'Aucun compte n''existe avec cet e-mail. La personne doit d''abord s''inscrire.',
      hint = 'compte_introuvable';
  end if;
  if v_son_org = v_org then
    raise exception using message = 'Cette personne fait déjà partie de l''organisation.', hint = 'deja_membre';
  end if;
  if v_son_org is not null then
    raise exception using message = 'Cette personne appartient déjà à une autre organisation.', hint = 'autre_organisation';
  end if;

  update public.profiles
    set id_organisation = v_org, id_equipe = p_equipe, role = 'membre'
    where id = v_id;
  return v_id;
end;
$$;

-- Changer l'équipe d'un membre (une équipe de la même organisation).
create function public.changer_equipe_membre(p_membre uuid, p_equipe bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_org bigint := public.organisation_si_admin();
begin
  if not exists (select 1 from public.equipes where id_equipe = p_equipe and id_organisation = v_org) then
    raise exception using message = 'Choisis une équipe de ton organisation.', hint = 'equipe_introuvable';
  end if;
  update public.profiles set id_equipe = p_equipe where id = p_membre and id_organisation = v_org;
  if not found then
    raise exception using message = 'Cette personne ne fait pas partie de ton organisation.', hint = 'membre_introuvable';
  end if;
end;
$$;

-- Changer le rôle d'un membre. On ne change pas son propre rôle ; le dernier admin garde le sien.
create function public.changer_role(p_membre uuid, p_role text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_org     bigint := public.organisation_si_admin();
  v_actuel  text;
  v_admins  int;
begin
  if p_role not in ('admin', 'membre') then
    raise exception using message = 'Rôle inconnu.', hint = 'role_invalide';
  end if;
  if p_membre = auth.uid() then
    raise exception using message = 'Tu ne peux pas changer ton propre rôle.', hint = 'son_propre_role';
  end if;

  -- Verrouille les admins de l'organisation pendant la vérification « dernier admin »
  perform 1 from public.profiles where id_organisation = v_org and role = 'admin' for update;

  select role into v_actuel from public.profiles where id = p_membre and id_organisation = v_org for update;
  if not found then
    raise exception using message = 'Cette personne ne fait pas partie de ton organisation.', hint = 'membre_introuvable';
  end if;

  if v_actuel = 'admin' and p_role = 'membre' then
    select count(*) into v_admins from public.profiles where id_organisation = v_org and role = 'admin';
    if v_admins <= 1 then
      raise exception using message = 'C''est le dernier admin : nomme d''abord un autre admin.', hint = 'dernier_admin';
    end if;
  end if;

  update public.profiles set role = p_role where id = p_membre;
end;
$$;

-- Retirer quelqu'un de l'organisation : ses fiches restent dans leur équipe. Le dernier admin ne peut pas être retiré.
create function public.retirer_membre(p_membre uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_org    bigint := public.organisation_si_admin();
  v_role   text;
  v_admins int;
begin
  perform 1 from public.profiles where id_organisation = v_org and role = 'admin' for update;

  select role into v_role from public.profiles where id = p_membre and id_organisation = v_org for update;
  if not found then
    raise exception using message = 'Cette personne ne fait pas partie de ton organisation.', hint = 'membre_introuvable';
  end if;

  if v_role = 'admin' then
    select count(*) into v_admins from public.profiles where id_organisation = v_org and role = 'admin';
    if v_admins <= 1 then
      raise exception using message = 'C''est le dernier admin : nomme d''abord un autre admin.', hint = 'dernier_admin';
    end if;
  end if;

  update public.profiles
    set id_organisation = null, id_equipe = null, role = 'membre'
    where id = p_membre;
end;
$$;


-- -----------------------------------------------------------------------------
-- 3. Droits d'appel : seulement les personnes connectées (chaque fonction vérifie ensuite le rôle admin).
-- -----------------------------------------------------------------------------
revoke execute on function public.organisation_si_admin() from public, anon;
revoke execute on function public.creer_equipe(text) from public, anon;
revoke execute on function public.renommer_equipe(bigint, text) from public, anon;
revoke execute on function public.supprimer_equipe(bigint) from public, anon;
revoke execute on function public.ajouter_membre(text, bigint) from public, anon;
revoke execute on function public.changer_equipe_membre(uuid, bigint) from public, anon;
revoke execute on function public.changer_role(uuid, text) from public, anon;
revoke execute on function public.retirer_membre(uuid) from public, anon;

grant execute on function public.organisation_si_admin() to authenticated;
grant execute on function public.creer_equipe(text) to authenticated;
grant execute on function public.renommer_equipe(bigint, text) to authenticated;
grant execute on function public.supprimer_equipe(bigint) to authenticated;
grant execute on function public.ajouter_membre(text, bigint) to authenticated;
grant execute on function public.changer_equipe_membre(uuid, bigint) to authenticated;
grant execute on function public.changer_role(uuid, text) to authenticated;
grant execute on function public.retirer_membre(uuid) to authenticated;
