-- =============================================================================
-- PowerBrain — migration 0005 : droits d'accès pour le Lot 3 (les liens)
-- À lancer à la main dans le SQL Editor de Supabase, APRÈS 0004.
--
-- Les personnes connectées peuvent maintenant créer et retirer des liens entre fiches.
-- Les règles de la base (migration 0001) restent les gardiennes :
--   - fiche_1 < fiche_2 (contrainte liens_fiche1_inferieure_fiche2) : pas de lien d'une fiche vers elle-même ;
--   - un même couple n'existe qu'une fois (contrainte liens_couple_unique) ;
--   - les deux fiches sont dans la même équipe (trigger liens_meme_equipe).
-- Pas de droit de modifier un lien (update) : on retire, puis on recrée.
-- Qui a le droit de relier (membres de l'équipe de la fiche, admin) est vérifié par l'application,
-- côté serveur, avec le rôle lu dans profiles. La RLS viendra à l'étape « Sécuriser ».
-- =============================================================================

grant insert, delete on public.liens to authenticated;
