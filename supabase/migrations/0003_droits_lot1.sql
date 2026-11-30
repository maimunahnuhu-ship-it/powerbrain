-- =============================================================================
-- PowerBrain — migration 0003 : droits d'accès aux tables pour le Lot 1
-- À lancer à la main dans le SQL Editor de Supabase, APRÈS 0002.
--
-- Pourquoi : les projets Supabase récents ne donnent plus automatiquement aux personnes connectées
-- (rôle « authenticated ») le droit de lire les tables créées en SQL. Sans ces droits, l'application
-- reçoit « permission denied for table profiles » juste après la connexion.
--
-- On donne seulement ce dont le Lot 1 a besoin (principe du moindre droit) :
--   - lire son profil, le nom de son organisation et de son équipe ;
--   - modifier UNIQUEMENT son prénom et son nom (droit limité à ces 2 colonnes :
--     impossible de changer son rôle, son équipe ou son organisation depuis le navigateur).
-- Rien pour « anon » (visiteur non connecté). La création d'organisation passe par la fonction
-- creer_organisation (migration 0002), qui a ses propres droits.
-- Les droits sur fiches et liens viendront avec les lots qui en ont besoin.
-- La RLS (qui limitera chaque personne à SES lignes) sera posée à l'étape « Sécuriser ».
-- =============================================================================

grant usage on schema public to authenticated;

grant select on public.profiles      to authenticated;
grant select on public.organisations to authenticated;
grant select on public.equipes       to authenticated;

-- Mon profil (E13) : seulement le prénom et le nom
grant update (firstname, lastname) on public.profiles to authenticated;
