-- =============================================================================
-- PowerBrain — migration 0004 : droits d'accès pour le Lot 2 (les fiches)
-- À lancer à la main dans le SQL Editor de Supabase, APRÈS 0003.
--
-- Même principe que 0003 : on donne aux personnes connectées (rôle « authenticated »)
-- seulement ce dont le Lot 2 a besoin.
--   - fiches : lire, créer, supprimer ; modifier SEULEMENT titre, contenu, tags, source et url_source.
--     Pas de droit de modifier id_equipe ni id_auteur : une fiche ne change jamais d'équipe ni d'auteur.
--   - liens  : lire seulement (compter les liens, trouver les fiches isolées).
--     Créer et retirer un lien viendra au Lot 3.
-- La suppression d'une fiche emporte ses liens (« on delete cascade », migration 0001) :
-- la base le fait elle-même, il n'y a pas besoin d'un droit de suppression sur liens.
-- Qui a le droit de faire quoi (membre de l'équipe, auteur, admin) est vérifié par l'application,
-- côté serveur, avec le rôle lu dans profiles. La RLS viendra à l'étape « Sécuriser ».
-- Rien pour « anon » (visiteur non connecté).
-- =============================================================================

grant select, insert, delete on public.fiches to authenticated;
grant update (titre, contenu, tags, source, url_source) on public.fiches to authenticated;

grant select on public.liens to authenticated;
