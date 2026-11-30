-- =============================================================================
-- PowerBrain — données de test « Studio Nova » (supabase/seed.sql)
-- Ce n'est PAS une migration : à lancer à la main dans le SQL Editor de Supabase,
-- APRÈS 0001_init.sql, une seule fois.
--
-- Prérequis : les 3 comptes existent déjà dans Authentication (et donc dans profiles) :
--   admin@studionova.test, lea@studionova.test, tom@studionova.test
-- Les id sont retrouvés grâce à l'e-mail (aucun id écrit en dur).
-- Les prénoms et noms des profils ne sont pas modifiés.
--
-- Contenu : 1 organisation, 6 équipes, 72 fiches (12 par équipe), 96 liens (16 par équipe).
-- Dans chaque équipe : la 1re fiche est le « carrefour » (la plus reliée), la 12e est isolée.
-- Tout le script est dans un seul bloc : si une étape échoue, rien n'est enregistré.
-- =============================================================================

do $seed$
declare
  v_admin uuid;
  v_lea   uuid;
  v_tom   uuid;
  v_org   bigint;
  v_produit    bigint;
  v_marketing  bigint;
  v_ventes     bigint;
  v_contenu    bigint;
  v_finance    bigint;
  v_operations bigint;
  v_nb integer;
begin
  -- ---------------------------------------------------------------------------
  -- 0. Vérifications avant de commencer
  -- ---------------------------------------------------------------------------
  select id into v_admin from public.profiles where lower(email) = 'admin@studionova.test';
  select id into v_lea   from public.profiles where lower(email) = 'lea@studionova.test';
  select id into v_tom   from public.profiles where lower(email) = 'tom@studionova.test';

  if v_admin is null or v_lea is null or v_tom is null then
    raise exception 'Il manque un ou plusieurs comptes dans profiles (admin@, lea@, tom@studionova.test). Crée-les d''abord dans Authentication.';
  end if;

  if exists (select 1 from public.organisations where nom = 'Studio Nova') then
    raise exception 'Studio Nova existe déjà : le seed a déjà été lancé. Rien n''a été modifié.';
  end if;

  -- ---------------------------------------------------------------------------
  -- 1. Organisation
  -- ---------------------------------------------------------------------------
  insert into public.organisations (nom, created_at)
  values ('Studio Nova', timestamptz '2026-07-25 09:00:00+02')
  returning id_organisation into v_org;

  -- ---------------------------------------------------------------------------
  -- 2. Équipes
  -- ---------------------------------------------------------------------------
  insert into public.equipes (nom, id_organisation) values ('Produit', v_org)    returning id_equipe into v_produit;
  insert into public.equipes (nom, id_organisation) values ('Marketing', v_org)  returning id_equipe into v_marketing;
  insert into public.equipes (nom, id_organisation) values ('Ventes', v_org)     returning id_equipe into v_ventes;
  insert into public.equipes (nom, id_organisation) values ('Contenu', v_org)    returning id_equipe into v_contenu;
  insert into public.equipes (nom, id_organisation) values ('Finance', v_org)    returning id_equipe into v_finance;
  insert into public.equipes (nom, id_organisation) values ('Opérations', v_org) returning id_equipe into v_operations;

  -- ---------------------------------------------------------------------------
  -- 3. Profils : organisation, équipe et rôle (prénoms et noms inchangés)
  -- ---------------------------------------------------------------------------
  update public.profiles set id_organisation = v_org, id_equipe = v_produit,   role = 'admin'  where id = v_admin;
  update public.profiles set id_organisation = v_org, id_equipe = v_marketing, role = 'membre' where id = v_lea;
  update public.profiles set id_organisation = v_org, id_equipe = v_produit,   role = 'membre' where id = v_tom;


  -- ---------------------------------------------------------------------------
  -- 4. Fiches (created_at étalé sur les 128 derniers jours, dont aujourd'hui)
  -- ---------------------------------------------------------------------------
  insert into public.fiches (titre, contenu, tags, id_equipe, id_auteur, source, url_source, created_at) values

    -- Produit
    ('Roadmap T1',
     'Trois chantiers pour le premier trimestre : l''export Markdown, le cerveau 3D et la dictée. On livre une fonctionnalité à la fois, testée avant d''être poussée. L''ordre vient de la Priorisation RICE.',
     array['stratégie', 'roadmap']::text[], v_produit, v_admin, 'main', null, now() - interval '5 minutes'),  -- carrefour
    ('Retours utilisateurs',
     'Synthèse des douze entretiens de novembre. Les personnes veulent retrouver une décision en moins de 30 secondes. Elles trouvent le cerveau 3D impressionnant, mais demandent un filtre par tag.',
     array['utilisateurs', 'idées']::text[], v_produit, v_tom, 'collé', null, now() - interval '1 days' - interval '7 hours'),
    ('Design system',
     'Direction D retenue : bioluminescence holographique. Fond très sombre, verre bleuté, cyan pour l''action principale. Tout nouveau composant passe d''abord par le prototype.',
     array['design', 'process']::text[], v_produit, v_admin, 'main', null, now() - interval '9 days' - interval '0 hours'),
    ('Parcours d''inscription',
     'Inscription en deux écrans : le compte, puis l''organisation. Une première équipe « Mon équipe » est créée automatiquement. Objectif : créer sa première fiche en moins de deux minutes.',
     array['utilisateurs', 'process']::text[], v_produit, v_tom, 'main', null, now() - interval '14 days' - interval '8 hours'),
    ('Priorisation RICE',
     'On note chaque idée sur la portée, l''impact, la confiance et l''effort. Le score sert à trier le backlog, pas à décider à notre place. Méthode vue dans une conférence produit, en lien.',
     array['stratégie', 'méthode']::text[], v_produit, v_admin, 'vidéo', 'https://www.youtube.com/watch?v=studionova-rice', now() - interval '30 days' - interval '3 hours'),
    ('Spécs export Markdown',
     'Un dossier par équipe, un fichier .md par fiche. Les liens sont écrits [[NomÉquipe/Titre]] pour qu''Obsidian les comprenne. Le .zip doit s''ouvrir sans aucune configuration.',
     array['export', 'technique']::text[], v_produit, v_tom, 'dictée', null, now() - interval '2 days' - interval '5 hours'),
    ('Tests utilisateurs',
     'Cinq personnes, un parcours précis, aucune aide pendant le test. On note chaque hésitation de plus de cinq secondes. Le prochain test portera sur la création d''une fiche à l''oral.',
     array['utilisateurs', 'méthode']::text[], v_produit, v_admin, 'vidéo', 'https://www.youtube.com/watch?v=studionova-tests-utilisateurs', now() - interval '21 days' - interval '3 hours'),
    ('Principes du cerveau 3D',
     'Un neurone par fiche, une synapse par lien, une zone par équipe. Un membre voit tout le cerveau, mais seule sa zone contient de vraies fiches. Les autres lobes sont décoratifs.',
     array['design', 'idées']::text[], v_produit, v_tom, 'dictée', null, now() - interval '3 days' - interval '3 hours'),
    ('Glossaire produit',
     'Fiche : une idée. Lien : une relation entre deux fiches d''une même équipe. Neurone isolé : une fiche sans aucun lien. Carrefour : une fiche très reliée.',
     array['méthode']::text[], v_produit, v_admin, 'main', null, now() - interval '60 days' - interval '6 hours'),
    ('Backlog idées',
     'Apprendre une vidéo YouTube, découper un texte avec l''IA, ajouter une photo de profil. Tout cela attend la priorité 2. On en reparle après la mise en production.',
     array['idées', 'roadmap']::text[], v_produit, v_tom, 'collé', null, now() - interval '45 days' - interval '0 hours'),
    ('Critères de qualité',
     'Une fonctionnalité est finie quand elle est testée en local, en préprod, puis relue. Les messages d''erreur sont clairs et en français. Même vidéo que pour les tests utilisateurs.',
     array['process', 'méthode']::text[], v_produit, v_admin, 'vidéo', 'https://www.youtube.com/watch?v=studionova-tests-utilisateurs', now() - interval '75 days' - interval '3 hours'),
    ('Décision : une équipe par membre',
     'On a tranché : chaque membre appartient à une seule équipe. Pour partager une fiche, l''admin la duplique. C''est plus simple à comprendre et à sécuriser.',
     array['décisions']::text[], v_produit, v_admin, 'main', null, now() - interval '100 days' - interval '7 hours'),  -- isolée

    -- Marketing
    ('Persona cliente type',
     'Camille, 34 ans, indépendante, gère seule sa communication. Elle manque de temps et veut des idées prêtes à publier. Elle lit ses mails le matin et regarde Instagram le soir.',
     array['clients', 'stratégie']::text[], v_marketing, v_lea, 'main', null, now() - interval '5 minutes'),  -- carrefour
    ('Calendrier éditorial',
     'Trois publications par semaine : un Reel le mardi, un carrousel le jeudi, une story chaque jour. La Newsletter mensuelle part le premier lundi du mois. Tout est planifié deux semaines à l''avance.',
     array['process', 'idées']::text[], v_marketing, v_admin, 'main', null, now() - interval '1 days' - interval '7 hours'),
    ('Ton de la marque',
     'On parle comme à une amie : direct, chaleureux, concret. Pas de jargon, pas de promesses magiques. On tutoie sur Instagram, on vouvoie dans les devis.',
     array['marque']::text[], v_marketing, v_lea, 'dictée', null, now() - interval '2 days' - interval '5 hours'),
    ('Hooks Reels qui marchent',
     'Les trois premières secondes décident de tout. Ce qui marche : une question directe, un chiffre surprenant, ou « l''erreur que tout le monde fait ». Notes prises pendant une masterclass sur les Reels.',
     array['idées', 'apprentissage']::text[], v_marketing, v_lea, 'vidéo', 'https://www.youtube.com/watch?v=studionova-masterclass-reels', now() - interval '3 days' - interval '3 hours'),
    ('Newsletter mensuelle',
     'Un seul sujet par newsletter, une seule action demandée. Objet court, moins de 45 caractères. Taux d''ouverture moyen : 41 %.',
     array['process', 'clients']::text[], v_marketing, v_admin, 'main', null, now() - interval '6 days' - interval '6 hours'),
    ('Heure idéale de publication',
     'D''après les statistiques Instagram, notre audience est la plus active entre 18 h et 20 h. On publie donc à 18 h 30. On revérifie chaque trimestre.',
     array['décisions', 'outils']::text[], v_marketing, v_lea, 'collé', null, now() - interval '8 days' - interval '2 hours'),
    ('Charte Instagram',
     'Couleurs de la marque sur chaque visuel, logo en bas à droite. Une seule police pour les titres. Les sous-titres sont toujours activés sur les Reels.',
     array['marque', 'process']::text[], v_marketing, v_admin, 'main', null, now() - interval '20 days' - interval '5 hours'),
    ('Campagne de rentrée',
     'Thème : reprendre en main son organisation. Cible : la Persona cliente type. Trois Reels, deux carrousels et une newsletter sur trois semaines.',
     array['stratégie', 'clients']::text[], v_marketing, v_lea, 'dictée', null, now() - interval '35 days' - interval '2 hours'),
    ('Format carrousel',
     'Sept slides maximum. La première pose le problème, la dernière donne l''action. Même masterclass que pour les Reels : un carrousel se lit, un Reel se regarde.',
     array['idées', 'apprentissage']::text[], v_marketing, v_lea, 'vidéo', 'https://www.youtube.com/watch?v=studionova-masterclass-reels', now() - interval '50 days' - interval '8 hours'),
    ('Objet de mail qui convertit',
     'Conversation avec Claude sur nos objets de mail. Les objets avec un prénom et une question obtiennent plus d''ouvertures. À tester sur la prochaine newsletter.',
     array['apprentissage', 'clients']::text[], v_marketing, v_admin, 'collé', null, now() - interval '64 days' - interval '7 hours'),
    ('Partenariats créateurs',
     'On cherche des créatrices de 5 000 à 30 000 abonnées, dans l''organisation et la productivité. Échange de visibilité plutôt que paiement au début. Contrat simple, avec mention claire du partenariat.',
     array['stratégie']::text[], v_marketing, v_lea, 'main', null, now() - interval '90 days' - interval '0 hours'),
    ('Bilan campagne été',
     'La campagne d''été a obtenu deux fois moins de réponses que prévu. Trop de messages différents en même temps. Décision : un seul message par campagne.',
     array['décisions']::text[], v_marketing, v_admin, 'dictée', null, now() - interval '120 days' - interval '3 hours'),  -- isolée

    -- Ventes
    ('Script de découverte',
     'Cinq questions avant de parler du produit. Quel est votre plus gros problème d''organisation ? Comment faites-vous aujourd''hui ? On écoute 80 % du temps.',
     array['prospection', 'process']::text[], v_ventes, v_admin, 'main', null, now() - interval '4 days' - interval '1 hours'),  -- carrefour
    ('Objections fréquentes',
     '« C''est comme Notion ? » : non, voir l''Argumentaire vs Notion. « C''est trop cher » : on compare au temps perdu à chercher une information. « On n''a pas le temps » : une fiche prend trente secondes.',
     array['prospection', 'clients']::text[], v_ventes, v_admin, 'dictée', null, now() - interval '12 days' - interval '3 hours'),
    ('Grille tarifaire',
     'Trois offres : Solo, Équipe et Organisation. Le prix dépend du nombre de membres, pas du nombre de fiches. Remise de 20 % pour un paiement annuel.',
     array['prix']::text[], v_ventes, v_admin, 'main', null, now() - interval '40 days' - interval '1 hours'),
    ('Pipeline T4',
     'Douze prospects en cours, dont quatre en négociation. Montant total estimé : 18 400 €. Deux relances à faire cette semaine.',
     array['prospection', 'chiffres']::text[], v_ventes, v_admin, 'collé', null, now() - interval '5 days' - interval '8 hours'),
    ('Relance J+3',
     'Trois jours après un rendez-vous, on envoie un message court avec un seul lien. Pas de formule toute faite. Une question ouverte suffit.',
     array['prospection', 'process']::text[], v_ventes, v_admin, 'main', null, now() - interval '7 days' - interval '4 hours'),
    ('Démo type',
     'Démo de 20 minutes : 5 minutes de questions, 10 minutes sur leur cas, 5 minutes pour la suite. On montre le cerveau 3D en dernier, c''est l''effet waouh. La démo de référence est en lien.',
     array['process', 'clients']::text[], v_ventes, v_admin, 'vidéo', 'https://www.youtube.com/watch?v=studionova-demo-reference', now() - interval '15 days' - interval '6 hours'),
    ('Cas client Atelier',
     'Un atelier de six personnes a centralisé ses process en un mois. Les nouveaux sont autonomes en une semaine au lieu de trois. C''est notre meilleur argument pour les petites équipes.',
     array['clients', 'preuves']::text[], v_ventes, v_admin, 'main', null, now() - interval '28 days' - interval '7 hours'),
    ('Argumentaire vs Notion',
     'Notion range des documents ; PowerBrain capture une idée en parlant ou en collant. Le savoir devient visible sous forme de cerveau. Et il s''exporte vers n''importe quelle IA.',
     array['prospection', 'concurrence']::text[], v_ventes, v_admin, 'dictée', null, now() - interval '33 days' - interval '6 hours'),
    ('Onboarding client',
     'Première semaine : créer dix fiches clés et les relier. Deuxième semaine : ajouter l''équipe. On reprend la vidéo de la démo pour la prise en main.',
     array['clients', 'process']::text[], v_ventes, v_admin, 'vidéo', 'https://www.youtube.com/watch?v=studionova-demo-reference', now() - interval '55 days' - interval '7 hours'),
    ('Signaux d''achat',
     'Le prospect demande le prix, parle de son équipe ou pose une question sur l''export : c''est le moment de proposer un essai. S''il demande une démo pour un collègue, il est presque convaincu.',
     array['prospection']::text[], v_ventes, v_admin, 'collé', null, now() - interval '70 days' - interval '4 hours'),
    ('Remises autorisées',
     '10 % maximum sans validation. Au-delà, il faut l''accord de l''admin. Jamais de remise sur la première facture d''un essai.',
     array['prix', 'décisions']::text[], v_ventes, v_admin, 'main', null, now() - interval '85 days' - interval '1 hours'),
    ('Process de devis',
     'Le devis part dans les 24 heures après le rendez-vous. Il reprend les mots du client. Il est valable 30 jours.',
     array['process']::text[], v_ventes, v_admin, 'main', null, now() - interval '110 days' - interval '5 hours'),  -- isolée

    -- Contenu
    ('Idées de vidéos',
     'Cinq sujets pour le mois : le cerveau 3D en 30 secondes, une journée type, trois erreurs d''organisation, l''avant / après d''une équipe et les coulisses d''un tournage. On commence par celle qui demande le moins de montage.',
     array['vidéo', 'idées']::text[], v_contenu, v_admin, 'main', null, now() - interval '5 minutes'),  -- carrefour
    ('Masterclass SEO (transcription)',
     'Transcription de la masterclass : un article doit répondre à une seule question. Le titre reprend les mots que les gens tapent dans Google. Les liens internes comptent autant que les liens externes.',
     array['seo', 'apprentissage']::text[], v_contenu, v_admin, 'vidéo', 'https://www.youtube.com/watch?v=studionova-masterclass-seo', now() - interval '9 days' - interval '0 hours'),
    ('Plan d''article pilier',
     'Un article long qui couvre tout un sujet, relié à dix articles courts. Structure : problème, méthode, exemples, outils. Les Mots-clés prioritaires apparaissent dans les intertitres.',
     array['seo', 'process']::text[], v_contenu, v_admin, 'main', null, now() - interval '18 days' - interval '0 hours'),
    ('Banque d''accroches',
     '« Vous perdez une heure par jour à chercher une information. » « Votre équipe sait des choses que votre IA ignore. » « Une idée par fiche, et tout devient clair. » On en ajoute une par semaine.',
     array['idées', 'écriture']::text[], v_contenu, v_admin, 'collé', null, now() - interval '10 days' - interval '7 hours'),
    ('Checklist publication',
     'Relire à voix haute. Vérifier les sous-titres. Ajouter l''appel à l''action. Programmer à l''heure prévue.',
     array['process']::text[], v_contenu, v_admin, 'main', null, now() - interval '26 days' - interval '2 hours'),
    ('Tournage en 1 jour',
     'On tourne quatre vidéos en une matinée, en changeant seulement de haut. L''après-midi sert au montage des deux premières. Matériel : un téléphone, un micro-cravate et une fenêtre.',
     array['vidéo', 'process']::text[], v_contenu, v_admin, 'dictée', null, now() - interval '38 days' - interval '5 hours'),
    ('Montage court format',
     'Une coupe toutes les deux à trois secondes. Sous-titres en gros, centrés. Musique douce, jamais par-dessus la voix. Le tutoriel suivi est en lien.',
     array['vidéo', 'outils']::text[], v_contenu, v_admin, 'vidéo', 'https://www.youtube.com/watch?v=studionova-montage-court', now() - interval '5 minutes'),
    ('Guide de style',
     'Phrases courtes. Un mot simple plutôt qu''un mot savant. Pas plus de deux émojis par publication. Une seule idée par paragraphe.',
     array['écriture', 'marque']::text[], v_contenu, v_admin, 'main', null, now() - interval '58 days' - interval '1 hours'),
    ('Sujets tendance',
     'Les recherches sur « organiser son savoir » et « second cerveau » montent depuis septembre. On prépare deux vidéos et un article sur ce thème.',
     array['idées', 'seo']::text[], v_contenu, v_admin, 'collé', null, now() - interval '72 days' - interval '0 hours'),
    ('Interview fondatrice',
     'Vingt minutes avec la fondatrice sur l''histoire de Studio Nova. On en tire six extraits courts. Questions préparées à l''avance, réponses spontanées.',
     array['vidéo', 'marque']::text[], v_contenu, v_admin, 'vidéo', 'https://www.youtube.com/watch?v=studionova-interview-fondatrice', now() - interval '95 days' - interval '8 hours'),
    ('Recyclage de contenu',
     'Chaque vidéo longue donne trois Reels, un carrousel et un paragraphe de newsletter. Une bonne idée se publie au moins trois fois, sous trois formes.',
     array['process', 'idées']::text[], v_contenu, v_admin, 'dictée', null, now() - interval '115 days' - interval '4 hours'),
    ('Mots-clés prioritaires',
     'Second cerveau, base de connaissances, organisation d''équipe, mémoire d''entreprise. Ce sont les mots-clés tirés de la masterclass SEO. On les reprend dans les titres et les descriptions.',
     array['seo']::text[], v_contenu, v_admin, 'vidéo', 'https://www.youtube.com/watch?v=studionova-masterclass-seo', now() - interval '127 days' - interval '7 hours'),  -- isolée

    -- Finance
    ('Budget 2027',
     'Budget prévisionnel de 96 000 € pour l''année : 60 % pour les salaires, 15 % pour les outils, 25 % pour le marketing. Revu chaque trimestre avec le Prévisionnel de trésorerie.',
     array['budget', 'stratégie']::text[], v_finance, v_admin, 'main', null, now() - interval '1 days' - interval '7 hours'),  -- carrefour
    ('Prévisionnel de trésorerie',
     'On garde trois mois de dépenses d''avance. Le point bas de l''année tombe en août. Mise à jour chaque premier lundi du mois.',
     array['trésorerie', 'budget']::text[], v_finance, v_admin, 'collé', null, now() - interval '11 days' - interval '5 hours'),
    ('Coûts d''API IA',
     'Les coûts d''IA arriveront avec la priorité 2. On les estime à 40 € par mois au début. Les clés d''API restent côté serveur, jamais dans le navigateur.',
     array['outils', 'budget']::text[], v_finance, v_admin, 'dictée', null, now() - interval '16 days' - interval '4 hours'),
    ('Notes de frais',
     'Photo du justificatif le jour même, dans le dossier partagé. Remboursement à la fin du mois. Pas de note de frais sans justificatif.',
     array['process']::text[], v_finance, v_admin, 'main', null, now() - interval '23 days' - interval '8 hours'),
    ('Facturation récurrente',
     'Les abonnements clients sont facturés le 1er du mois. Relance automatique à J+7, puis appel à J+15.',
     array['process', 'trésorerie']::text[], v_finance, v_admin, 'main', null, now() - interval '31 days' - interval '1 hours'),
    ('Seuil de rentabilité',
     'Il faut 140 clients Équipe pour couvrir les charges fixes. Calcul refait avec la méthode de la formation comptabilité, en lien. Objectif : l''atteindre en juin.',
     array['budget', 'chiffres']::text[], v_finance, v_admin, 'vidéo', 'https://www.youtube.com/watch?v=studionova-formation-compta', now() - interval '47 days' - interval '5 hours'),
    ('Fournisseurs',
     'Hébergement, nom de domaine, outil de facturation et banque. Contrat et échéance notés pour chaque fournisseur. On renégocie une fois par an.',
     array['outils']::text[], v_finance, v_admin, 'main', null, now() - interval '66 days' - interval '3 hours'),
    ('Suivi de TVA',
     'Déclaration trimestrielle. On met de côté 20 % de chaque encaissement sur un compte séparé. Même formation comptabilité que pour le seuil de rentabilité.',
     array['process', 'fiscalité']::text[], v_finance, v_admin, 'vidéo', 'https://www.youtube.com/watch?v=studionova-formation-compta', now() - interval '79 days' - interval '4 hours'),
    ('Subventions possibles',
     'Trois pistes : la région, la BPI et un concours d''innovation. Dossier à préparer avant fin janvier.',
     array['trésorerie', 'idées']::text[], v_finance, v_admin, 'collé', null, now() - interval '92 days' - interval '5 hours'),
    ('Clôture mensuelle',
     'Rapprochement bancaire, factures envoyées, notes de frais validées. Une heure, le dernier vendredi du mois.',
     array['process']::text[], v_finance, v_admin, 'dictée', null, now() - interval '3 days' - interval '3 hours'),
    ('Prix de revient',
     'Coût par client : hébergement, support et part des outils. Environ 4 € par mois et par client. On le recalcule à chaque nouvel outil.',
     array['budget', 'chiffres']::text[], v_finance, v_admin, 'main', null, now() - interval '104 days' - interval '8 hours'),
    ('Politique de remboursement',
     'Remboursement complet dans les 14 jours. Au-delà, on propose un avoir. Toujours une réponse en moins de 48 heures.',
     array['décisions', 'clients']::text[], v_finance, v_admin, 'main', null, now() - interval '124 days' - interval '4 hours'),  -- isolée

    -- Opérations
    ('Process d''onboarding',
     'Jour 1 : accès aux outils et présentation de l''équipe. Semaine 1 : lire les fiches de son équipe dans PowerBrain. Mois 1 : écrire ses dix premières fiches. La liste des Outils de l''équipe est dans une autre fiche.',
     array['process', 'équipe']::text[], v_operations, v_admin, 'main', null, now() - interval '5 minutes'),  -- carrefour
    ('Outils de l''équipe',
     'PowerBrain pour le savoir, un agenda partagé, une messagerie et un outil de facturation. Un outil n''entre que s''il en remplace un autre.',
     array['outils']::text[], v_operations, v_admin, 'collé', null, now() - interval '5 days' - interval '8 hours'),
    ('Règles d''accès',
     'Chacun ne voit que les fiches de son équipe. Les accès sont donnés par l''admin et retirés le jour du départ. Les mots de passe vont dans un gestionnaire, jamais dans un document.',
     array['sécurité', 'process']::text[], v_operations, v_admin, 'main', null, now() - interval '13 days' - interval '1 hours'),
    ('Automatisations Make',
     'Trois scénarios : nouvelle facture vers la comptabilité, nouveau client vers le CRM, formulaire vers une fiche à relire. Le tutoriel suivi est en lien.',
     array['outils', 'automatisation']::text[], v_operations, v_admin, 'vidéo', 'https://www.youtube.com/watch?v=studionova-tuto-make', now() - interval '19 days' - interval '7 hours'),
    ('Réunion hebdo',
     'Trente minutes le lundi. Chacun dit ce qu''il a fini, ce qu''il fait et ce qui le bloque. Les décisions deviennent des fiches PowerBrain.',
     array['process', 'équipe']::text[], v_operations, v_admin, 'dictée', null, now() - interval '10 days' - interval '7 hours'),
    ('Gestion des congés',
     'Demande deux semaines à l''avance dans l''agenda partagé. Jamais plus de deux personnes absentes en même temps.',
     array['équipe', 'process']::text[], v_operations, v_admin, 'main', null, now() - interval '37 days' - interval '7 hours'),
    ('Sauvegardes',
     'Export complet du cerveau chaque vendredi. Une copie en ligne, une copie hors ligne. Même tutoriel que pour les automatisations, pour la planification.',
     array['sécurité', 'outils']::text[], v_operations, v_admin, 'vidéo', 'https://www.youtube.com/watch?v=studionova-tuto-make', now() - interval '49 days' - interval '1 hours'),
    ('Checklist départ',
     'Retirer les accès, récupérer le matériel, transférer les fiches importantes. Un entretien de départ pour noter ce qui peut être amélioré.',
     array['process', 'sécurité']::text[], v_operations, v_admin, 'main', null, now() - interval '61 days' - interval '4 hours'),
    ('Registre RGPD',
     'Liste des données personnelles que nous gardons, pourquoi et pendant combien de temps. Mise à jour à chaque nouvel outil.',
     array['sécurité', 'juridique']::text[], v_operations, v_admin, 'collé', null, now() - interval '77 days' - interval '8 hours'),
    ('Support niveau 1',
     'Réponse en moins de 24 heures. Les questions qui reviennent deviennent des fiches. Au-delà de deux échanges, on passe au téléphone.',
     array['clients', 'process']::text[], v_operations, v_admin, 'main', null, now() - interval '88 days' - interval '4 hours'),
    ('Modèles de documents',
     'Devis, facture, contrat de partenariat et compte rendu de réunion. Tous dans le même dossier, avec la date de dernière mise à jour.',
     array['outils']::text[], v_operations, v_admin, 'main', null, now() - interval '101 days' - interval '5 hours'),
    ('Rituel de rétro',
     'Une fois par mois : ce qui a bien marché, ce qui a coincé, ce qu''on change. Une seule action retenue, notée dans une fiche.',
     array['équipe', 'méthode']::text[], v_operations, v_admin, 'dictée', null, now() - interval '118 days' - interval '7 hours');  -- isolée

  get diagnostics v_nb = row_count;
  if v_nb <> 72 then raise exception 'Fiches : % insérées au lieu de 72.', v_nb; end if;


  -- ---------------------------------------------------------------------------
  -- 5. Liens (uniquement à l'intérieur d'une équipe ; fiche_1 < fiche_2 grâce à least / greatest)
  -- ---------------------------------------------------------------------------
  insert into public.liens (fiche_1, fiche_2, created_at)
  select least(a.id_fiche, b.id_fiche),
         greatest(a.id_fiche, b.id_fiche),
         greatest(a.created_at, b.created_at) + interval '1 minute'
  from (values
    -- Produit
    (v_produit, 'Roadmap T1', 'Design system'),
    (v_produit, 'Roadmap T1', 'Parcours d''inscription'),
    (v_produit, 'Roadmap T1', 'Spécs export Markdown'),
    (v_produit, 'Roadmap T1', 'Principes du cerveau 3D'),
    (v_produit, 'Roadmap T1', 'Backlog idées'),
    (v_produit, 'Roadmap T1', 'Retours utilisateurs'),
    (v_produit, 'Retours utilisateurs', 'Design system'),
    (v_produit, 'Design system', 'Parcours d''inscription'),
    (v_produit, 'Parcours d''inscription', 'Priorisation RICE'),
    (v_produit, 'Priorisation RICE', 'Spécs export Markdown'),
    (v_produit, 'Spécs export Markdown', 'Tests utilisateurs'),
    (v_produit, 'Tests utilisateurs', 'Principes du cerveau 3D'),
    (v_produit, 'Principes du cerveau 3D', 'Glossaire produit'),
    (v_produit, 'Glossaire produit', 'Backlog idées'),
    (v_produit, 'Backlog idées', 'Critères de qualité'),
    (v_produit, 'Retours utilisateurs', 'Tests utilisateurs'),
    -- Marketing
    (v_marketing, 'Persona cliente type', 'Ton de la marque'),
    (v_marketing, 'Persona cliente type', 'Hooks Reels qui marchent'),
    (v_marketing, 'Persona cliente type', 'Heure idéale de publication'),
    (v_marketing, 'Persona cliente type', 'Format carrousel'),
    (v_marketing, 'Persona cliente type', 'Objet de mail qui convertit'),
    (v_marketing, 'Persona cliente type', 'Calendrier éditorial'),
    (v_marketing, 'Calendrier éditorial', 'Ton de la marque'),
    (v_marketing, 'Ton de la marque', 'Hooks Reels qui marchent'),
    (v_marketing, 'Hooks Reels qui marchent', 'Newsletter mensuelle'),
    (v_marketing, 'Newsletter mensuelle', 'Heure idéale de publication'),
    (v_marketing, 'Heure idéale de publication', 'Charte Instagram'),
    (v_marketing, 'Charte Instagram', 'Campagne de rentrée'),
    (v_marketing, 'Campagne de rentrée', 'Format carrousel'),
    (v_marketing, 'Format carrousel', 'Objet de mail qui convertit'),
    (v_marketing, 'Objet de mail qui convertit', 'Partenariats créateurs'),
    (v_marketing, 'Calendrier éditorial', 'Charte Instagram'),
    -- Ventes
    (v_ventes, 'Script de découverte', 'Grille tarifaire'),
    (v_ventes, 'Script de découverte', 'Pipeline T4'),
    (v_ventes, 'Script de découverte', 'Démo type'),
    (v_ventes, 'Script de découverte', 'Argumentaire vs Notion'),
    (v_ventes, 'Script de découverte', 'Signaux d''achat'),
    (v_ventes, 'Script de découverte', 'Objections fréquentes'),
    (v_ventes, 'Objections fréquentes', 'Grille tarifaire'),
    (v_ventes, 'Grille tarifaire', 'Pipeline T4'),
    (v_ventes, 'Pipeline T4', 'Relance J+3'),
    (v_ventes, 'Relance J+3', 'Démo type'),
    (v_ventes, 'Démo type', 'Cas client Atelier'),
    (v_ventes, 'Cas client Atelier', 'Argumentaire vs Notion'),
    (v_ventes, 'Argumentaire vs Notion', 'Onboarding client'),
    (v_ventes, 'Onboarding client', 'Signaux d''achat'),
    (v_ventes, 'Signaux d''achat', 'Remises autorisées'),
    (v_ventes, 'Objections fréquentes', 'Cas client Atelier'),
    -- Contenu
    (v_contenu, 'Idées de vidéos', 'Plan d''article pilier'),
    (v_contenu, 'Idées de vidéos', 'Banque d''accroches'),
    (v_contenu, 'Idées de vidéos', 'Tournage en 1 jour'),
    (v_contenu, 'Idées de vidéos', 'Guide de style'),
    (v_contenu, 'Idées de vidéos', 'Interview fondatrice'),
    (v_contenu, 'Idées de vidéos', 'Masterclass SEO (transcription)'),
    (v_contenu, 'Masterclass SEO (transcription)', 'Plan d''article pilier'),
    (v_contenu, 'Plan d''article pilier', 'Banque d''accroches'),
    (v_contenu, 'Banque d''accroches', 'Checklist publication'),
    (v_contenu, 'Checklist publication', 'Tournage en 1 jour'),
    (v_contenu, 'Tournage en 1 jour', 'Montage court format'),
    (v_contenu, 'Montage court format', 'Guide de style'),
    (v_contenu, 'Guide de style', 'Sujets tendance'),
    (v_contenu, 'Sujets tendance', 'Interview fondatrice'),
    (v_contenu, 'Interview fondatrice', 'Recyclage de contenu'),
    (v_contenu, 'Masterclass SEO (transcription)', 'Montage court format'),
    -- Finance
    (v_finance, 'Budget 2027', 'Coûts d''API IA'),
    (v_finance, 'Budget 2027', 'Notes de frais'),
    (v_finance, 'Budget 2027', 'Seuil de rentabilité'),
    (v_finance, 'Budget 2027', 'Suivi de TVA'),
    (v_finance, 'Budget 2027', 'Clôture mensuelle'),
    (v_finance, 'Budget 2027', 'Facturation récurrente'),
    (v_finance, 'Prévisionnel de trésorerie', 'Coûts d''API IA'),
    (v_finance, 'Coûts d''API IA', 'Notes de frais'),
    (v_finance, 'Notes de frais', 'Facturation récurrente'),
    (v_finance, 'Facturation récurrente', 'Seuil de rentabilité'),
    (v_finance, 'Seuil de rentabilité', 'Fournisseurs'),
    (v_finance, 'Fournisseurs', 'Suivi de TVA'),
    (v_finance, 'Suivi de TVA', 'Subventions possibles'),
    (v_finance, 'Subventions possibles', 'Clôture mensuelle'),
    (v_finance, 'Clôture mensuelle', 'Prix de revient'),
    (v_finance, 'Prévisionnel de trésorerie', 'Fournisseurs'),
    -- Opérations
    (v_operations, 'Process d''onboarding', 'Règles d''accès'),
    (v_operations, 'Process d''onboarding', 'Automatisations Make'),
    (v_operations, 'Process d''onboarding', 'Gestion des congés'),
    (v_operations, 'Process d''onboarding', 'Checklist départ'),
    (v_operations, 'Process d''onboarding', 'Support niveau 1'),
    (v_operations, 'Process d''onboarding', 'Réunion hebdo'),
    (v_operations, 'Outils de l''équipe', 'Règles d''accès'),
    (v_operations, 'Règles d''accès', 'Automatisations Make'),
    (v_operations, 'Automatisations Make', 'Réunion hebdo'),
    (v_operations, 'Réunion hebdo', 'Gestion des congés'),
    (v_operations, 'Gestion des congés', 'Sauvegardes'),
    (v_operations, 'Sauvegardes', 'Checklist départ'),
    (v_operations, 'Checklist départ', 'Registre RGPD'),
    (v_operations, 'Registre RGPD', 'Support niveau 1'),
    (v_operations, 'Support niveau 1', 'Modèles de documents'),
    (v_operations, 'Outils de l''équipe', 'Sauvegardes')
  ) as l(id_equipe, titre_a, titre_b)
  join public.fiches a on a.id_equipe = l.id_equipe and a.titre = l.titre_a
  join public.fiches b on b.id_equipe = l.id_equipe and b.titre = l.titre_b;

  get diagnostics v_nb = row_count;
  if v_nb <> 96 then raise exception 'Liens : % insérés au lieu de 96 (un titre ne correspond pas ?).', v_nb; end if;

  raise notice 'Studio Nova chargé : 6 équipes, 72 fiches, 96 liens.';
end
$seed$;
