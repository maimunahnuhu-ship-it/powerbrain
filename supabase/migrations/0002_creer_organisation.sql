-- =============================================================================
-- PowerBrain — migration 0002 : créer son organisation (écran E3 Bienvenue, user story V1)
-- À lancer à la main dans le SQL Editor de Supabase, APRÈS 0001_init.sql.
--
-- Une seule fonction, appelée par l'application avec supabase.rpc('creer_organisation', { p_nom }).
-- En une seule action (tout ou rien) :
--   1. crée l'organisation (nom saisi, ou « Mon organisation » s'il est vide) ;
--   2. crée sa première équipe « Mon équipe » ;
--   3. met la personne connectée dans cette organisation et cette équipe, avec le rôle admin.
--
-- Pourquoi une fonction plutôt que 3 requêtes depuis le front :
--   - si une étape échoue, rien n'est créé (pas d'organisation sans équipe ni admin) ;
--   - le rôle admin est posé par la base, jamais envoyé par le navigateur ;
--   - on vérifie que la personne n'a pas déjà une organisation.
-- La personne est reconnue par auth.uid() (son jeton de connexion), pas par un paramètre.
-- =============================================================================

create function public.creer_organisation(p_nom text)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user   uuid   := auth.uid();
  v_nom    text   := coalesce(nullif(btrim(p_nom), ''), 'Mon organisation');
  v_org    bigint;
  v_equipe bigint;
begin
  if v_user is null then
    raise exception 'Il faut être connecté pour créer une organisation.';
  end if;

  -- « for update » : bloque la ligne pendant l'action (deux clics rapides ne créent pas deux organisations)
  perform 1 from public.profiles
    where id = v_user and id_organisation is null
    for update;
  if not found then
    raise exception 'Tu fais déjà partie d''une organisation.';
  end if;

  insert into public.organisations (nom)
    values (v_nom)
    returning id_organisation into v_org;

  insert into public.equipes (nom, id_organisation)
    values ('Mon équipe', v_org)
    returning id_equipe into v_equipe;

  update public.profiles
    set id_organisation = v_org,
        id_equipe       = v_equipe,
        role            = 'admin'
    where id = v_user;

  return v_org;
end;
$$;

-- Seules les personnes connectées peuvent appeler la fonction.
revoke execute on function public.creer_organisation(text) from public, anon;
grant execute on function public.creer_organisation(text) to authenticated;
