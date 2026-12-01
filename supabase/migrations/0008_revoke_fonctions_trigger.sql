-- =============================================================================
-- PowerBrain — migration 0008 : retirer l'accès API aux 2 fonctions de trigger
-- À lancer à la main dans le SQL Editor de Supabase, APRÈS 0007.
-- Source : revue de sécurité (docs/securite.md, § 7.4).
--
-- check_lien_meme_equipe (0001) et handle_new_user (0001) ne servent qu'aux triggers.
-- Postgres refuse déjà de les exécuter hors d'un trigger, mais par défaut tout le monde a le droit
-- EXECUTE dessus, et l'API les propose. On retire ce droit : moindre droit, rien d'exposé pour rien.
-- Les triggers continuent de marcher (un trigger ne vérifie pas le droit EXECUTE de la personne).
-- =============================================================================

revoke execute on function public.check_lien_meme_equipe() from public, anon, authenticated;
revoke execute on function public.handle_new_user()        from public, anon, authenticated;
