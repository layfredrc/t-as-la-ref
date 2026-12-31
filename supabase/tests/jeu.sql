-- ============================================================
-- Règles du jeu (migration 008), vérifiées en SQL.
-- À lancer sur une base JETABLE où les migrations sont passées :
--   psql -v ON_ERROR_STOP=1 -f supabase/tests/jeu.sql
-- Tout est annulé à la fin (ROLLBACK).
-- ============================================================
BEGIN;

CREATE FUNCTION pg_temp.devenir(n INT) RETURNS VOID LANGUAGE sql AS $$
  SELECT SET_CONFIG('request.jwt.claims',
    CASE WHEN n = 0 THEN '{}' ELSE FORMAT('{"sub":"00000000-0000-0000-0000-%s"}', LPAD(n::text, 12, '0')) END, TRUE);
$$;
CREATE FUNCTION pg_temp.u(n INT) RETURNS UUID LANGUAGE sql AS $$
  SELECT ('00000000-0000-0000-0000-' || LPAD(n::text, 12, '0'))::uuid;
$$;
CREATE FUNCTION pg_temp.r(n INT) RETURNS UUID LANGUAGE sql AS $$
  SELECT ('10000000-0000-0000-0000-' || LPAD(n::text, 12, '0'))::uuid;
$$;
CREATE FUNCTION pg_temp.aura(n INT) RETURNS INT LANGUAGE sql AS $$
  SELECT COALESCE(SUM(montant), 0)::int FROM jeu_aura WHERE user_id = pg_temp.u(n);
$$;
CREATE FUNCTION pg_temp.expl(n INT, ref INT) RETURNS UUID LANGUAGE sql AS $$
  SELECT id FROM jeu_explications
  WHERE auteur_id = pg_temp.u(n) AND ref_id = pg_temp.r(ref) ORDER BY created_at DESC LIMIT 1;
$$;
CREATE FUNCTION pg_temp.vote(e UUID, o BOOLEAN) RETURNS JSONB LANGUAGE sql AS $$
  SELECT JSONB_BUILD_ARRAY(JSONB_BUILD_OBJECT('id', e, 'oui', o));
$$;
CREATE FUNCTION pg_temp.verifie(nom TEXT, vrai BOOLEAN) RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
  IF vrai IS NOT TRUE THEN RAISE EXCEPTION 'ÉCHEC : %', nom; END IF;
  RAISE NOTICE 'ok : %', nom;
END; $$;
CREATE FUNCTION pg_temp.refuse(nom TEXT, requete TEXT, attendu TEXT) RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
  BEGIN
    EXECUTE requete;
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM LIKE '%' || attendu || '%' THEN RAISE NOTICE 'ok : %', nom; RETURN; END IF;
    RAISE EXCEPTION 'ÉCHEC : % (%)', nom, SQLERRM;
  END;
  RAISE EXCEPTION 'ÉCHEC : % (accepté)', nom;
END; $$;

INSERT INTO auth.users (id) SELECT pg_temp.u(n) FROM GENERATE_SERIES(1, 40) n;
-- Une base Supabase peut déjà avoir créé ces lignes par trigger.
INSERT INTO users (id, username) SELECT pg_temp.u(n), 'joueur' || n FROM GENERATE_SERIES(1, 40) n
ON CONFLICT (id) DO UPDATE SET username = EXCLUDED.username;
INSERT INTO refs (id, slug, titre, media_url, media_type, auteur_id)
SELECT pg_temp.r(n), 'test-jeu-' || n, 'Ref ' || n,
  CASE WHEN n > 5 THEN 'https://www.tiktok.com/@a/video/' || n ELSE 'https://youtu.be/' || n END,
  CASE WHEN n > 5 THEN 'tiktok' ELSE 'youtube' END, pg_temp.u(1)
FROM GENERATE_SERIES(1, 8) n;

-- Écrire
SELECT pg_temp.devenir(0);
SELECT pg_temp.refuse('expliquer demande un compte', 'SELECT jeu_expliquer(pg_temp.r(1), ''x'')', 'non_connecte');
SELECT pg_temp.refuse('répondre demande un compte', 'SELECT jeu_repondre(pg_temp.r(1), ''avait'')', 'non_connecte');
SELECT pg_temp.devenir(2);
SELECT jeu_expliquer(pg_temp.r(1), 'brouillon');
SELECT jeu_expliquer(pg_temp.r(1), '  la   bonne ');
SELECT pg_temp.verifie('une seule explication, modifiable avant le premier vote',
  (SELECT ARRAY_AGG(texte) = ARRAY['la bonne'] FROM jeu_explications WHERE auteur_id = pg_temp.u(2)));
SELECT pg_temp.refuse('161 caractères refusés', 'SELECT jeu_expliquer(pg_temp.r(1), REPEAT(''a'', 161))', 'texte_invalide');

-- Gagner
SELECT pg_temp.devenir(3);
SELECT pg_temp.refuse('verdict fermé avant la réponse', 'SELECT jeu_verdict(pg_temp.r(1))', 'pas_encore_repondu');
SELECT pg_temp.verifie('première réponse acceptée', jeu_repondre(pg_temp.r(1), 'captee', pg_temp.vote(pg_temp.expl(2, 1), TRUE)));
SELECT pg_temp.verifie('+10 à l''auteur, +5 à celui qui a ramené la ref', pg_temp.aura(2) = 10 AND pg_temp.aura(1) = 5);
SELECT pg_temp.verifie('deuxième réponse ignorée', NOT jeu_repondre(pg_temp.r(1), 'captee', pg_temp.vote(pg_temp.expl(2, 1), TRUE)));
SELECT pg_temp.verifie('et sans aura', pg_temp.aura(2) = 10 AND pg_temp.aura(1) = 5);
SELECT pg_temp.verifie('verdict ouvert après la réponse', jeu_verdict(pg_temp.r(1))->'explications'->0->>'auteur' = 'joueur2');
SELECT pg_temp.verifie('pas de pourcentage sous dix réponses', jeu_verdict(pg_temp.r(1))->'pourcent' = 'null');
SELECT pg_temp.devenir(2);
SELECT pg_temp.refuse('plus modifiable après un vote', 'SELECT jeu_expliquer(pg_temp.r(1), ''autre'')', 'deja_jugee');
SELECT pg_temp.verifie('renvoyer le même texte passe', jeu_expliquer(pg_temp.r(1), 'la bonne') = pg_temp.expl(2, 1));

-- Tricher
SELECT jeu_repondre(pg_temp.r(1), 'captee', pg_temp.vote(pg_temp.expl(2, 1), TRUE));
SELECT pg_temp.verifie('voter pour soi ne compte pas', pg_temp.aura(2) = 10
  AND (SELECT capte_juges FROM jeu_explications WHERE id = pg_temp.expl(2, 1)) = 1);
SELECT pg_temp.devenir(1);
SELECT pg_temp.refuse('pas de réponse sur sa propre ref', 'SELECT jeu_repondre(pg_temp.r(1), ''avait'')', 'ta_ref');
SELECT pg_temp.devenir(4);
SELECT pg_temp.refuse('un seul « capté » par réponse',
  'SELECT jeu_repondre(pg_temp.r(1), ''captee'', pg_temp.vote(pg_temp.expl(2,1), TRUE) || pg_temp.vote(gen_random_uuid(), TRUE))', 'jugements_invalides');
SELECT pg_temp.refuse('« perdue » avec un oui refusée',
  'SELECT jeu_repondre(pg_temp.r(1), ''perdue'', pg_temp.vote(pg_temp.expl(2,1), TRUE))', 'jugements_invalides');
SELECT jeu_repondre(pg_temp.r(2), 'captee', pg_temp.vote(pg_temp.expl(2, 1), TRUE));
SELECT pg_temp.verifie('une explication d''une autre ref ne compte pas', pg_temp.aura(2) = 10 AND pg_temp.aura(1) = 5);

-- L'aiguille zinzin ne touche pas l'aura
SELECT jeu_repondre(pg_temp.r(1), 'avait', pg_temp.vote(pg_temp.expl(2, 1), TRUE));
SELECT pg_temp.verifie('zinzin monte, aura inchangée', pg_temp.aura(2) = 10
  AND (SELECT zinzin_oui = 1 AND capte_juges = 1 FROM jeu_explications WHERE id = pg_temp.expl(2, 1)));

-- Plafonds par personne et par jour : +30, -15
SELECT pg_temp.devenir(5);
SELECT jeu_expliquer(pg_temp.r(n), 'e' || n) FROM GENERATE_SERIES(1, 8) n;
SELECT pg_temp.devenir(6);
SELECT jeu_repondre(pg_temp.r(n), 'captee', pg_temp.vote(pg_temp.expl(5, n), TRUE)) FROM GENERATE_SERIES(1, 4) n;
SELECT pg_temp.verifie('+30 au plus par personne et par jour', pg_temp.aura(5) = 30);
SELECT jeu_repondre(pg_temp.r(n), 'perdue', pg_temp.vote(pg_temp.expl(5, n), FALSE)) FROM GENERATE_SERIES(5, 8) n;
SELECT pg_temp.verifie('-15 au plus par personne et par jour', pg_temp.aura(5) = 15);

-- À la casse au bout de -50
SELECT pg_temp.devenir(7);
SELECT jeu_expliquer(pg_temp.r(3), 'nulle');
DO $$ BEGIN FOR n IN 20..32 LOOP
  PERFORM pg_temp.devenir(n);
  PERFORM jeu_repondre(pg_temp.r(3), 'perdue', pg_temp.vote(pg_temp.expl(7, 3), FALSE));
END LOOP; END $$;
SELECT pg_temp.verifie('une explication coûte 50 aura au plus, solde négatif permis', pg_temp.aura(7) = -50
  AND (SELECT statut FROM jeu_explications WHERE id = pg_temp.expl(7, 3)) = 'casse');
SELECT pg_temp.verifie('pourcentage affiché dès dix réponses', jeu_verdict(pg_temp.r(3))->>'pourcent' = '0');
SELECT pg_temp.devenir(7);
SELECT jeu_expliquer(pg_temp.r(3), 'mieux');
SELECT pg_temp.verifie('on peut en réécrire une', (SELECT COUNT(*) FROM jeu_explications WHERE auteur_id = pg_temp.u(7)) = 2);

-- Tirage
SELECT pg_temp.devenir(8);
SELECT pg_temp.verifie('verticales d''abord',
  (SELECT BOOL_AND(x->>'media_type' = 'tiktok') FROM JSONB_ARRAY_ELEMENTS(jeu_tirer(3)) x WHERE x->>'slug' LIKE 'test-jeu-%'));
SELECT pg_temp.verifie('ni score ni auteur dans le tirage',
  jeu_tirer(20)::text !~ 'juges|auteur|joueur');
SELECT pg_temp.verifie('duel à deux explications différentes', (
  SELECT x->'duel'->0->>'id' <> x->'duel'->1->>'id' FROM JSONB_ARRAY_ELEMENTS(jeu_tirer(1, '{}', ARRAY['test-jeu-1'])) x));
SELECT pg_temp.devenir(9);
SELECT jeu_expliquer(pg_temp.r(1), 'x9'); SELECT pg_temp.devenir(10); SELECT jeu_expliquer(pg_temp.r(1), 'toute fraîche');
SELECT pg_temp.devenir(8);
SELECT pg_temp.verifie('trois essais, dont une fraîche en deuxième', (
  SELECT JSONB_ARRAY_LENGTH(x->'essais') = 3 AND x->'essais'->1->>'texte' IN ('x9', 'toute fraîche')
  FROM JSONB_ARRAY_ELEMENTS(jeu_tirer(1, '{}', ARRAY['test-jeu-1'])) x));
SELECT pg_temp.verifie('un défi garde l''ordre demandé', (
  SELECT ARRAY_AGG(x->>'slug') = ARRAY['test-jeu-4', 'test-jeu-7', 'test-jeu-2']
  FROM JSONB_ARRAY_ELEMENTS(jeu_tirer(6, '{}', ARRAY['test-jeu-4', 'test-jeu-7', 'test-jeu-2'])) x));
SELECT pg_temp.devenir(6);
SELECT pg_temp.verifie('jamais une ref déjà jouée', jeu_tirer(20)::text NOT LIKE '%test-jeu-%');
SELECT pg_temp.devenir(1);
SELECT pg_temp.verifie('ni sa propre ref', jeu_tirer(20)::text NOT LIKE '%test-jeu-%');
SELECT pg_temp.devenir(0);
SELECT pg_temp.verifie('ni celles jouées sans compte',
  jeu_tirer(20, (SELECT ARRAY_AGG(LEFT(id::text, 8)) FROM refs)) = '[]');

-- Le retour
SELECT pg_temp.devenir(2);
SELECT pg_temp.verifie('les passages racontent l''aura', (
  SELECT p->>'aura' = '10' AND p->>'aura_nouvelle' = '10' AND p->>'total' = '2'
    AND p->'lignes'->0->>'pseudo' = 'joueur3' AND p->'lignes'->0->>'aura' = '10'
    AND p->'lignes'->1->'explication'->>'axe' = 'zinzin'
  FROM (SELECT jeu_passages() AS p) x));
SELECT jeu_marquer_vu(NOW());
SELECT pg_temp.verifie('une fois vus, ils ne reviennent pas',
  jeu_passages()->>'total' = '0' AND jeu_passages()->>'aura' = '10');

-- Signaler
DO $$ BEGIN FOR n IN 11..13 LOOP
  PERFORM pg_temp.devenir(n);
  PERFORM jeu_signaler(pg_temp.expl(9, 1));
  PERFORM jeu_signaler(pg_temp.expl(9, 1));
  IF n = 12 THEN PERFORM pg_temp.verifie('deux signalements ne masquent pas',
    (SELECT statut FROM jeu_explications WHERE id = pg_temp.expl(9, 1)) = 'active'); END IF;
END LOOP; END $$;
SELECT pg_temp.verifie('trois comptes masquent', (SELECT statut FROM jeu_explications WHERE id = pg_temp.expl(9, 1)) = 'masquee');

-- Accès directs, avec les rôles du navigateur
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  BEGIN INSERT INTO jeu_aura (user_id, montant) VALUES (auth.uid(), 9999); RAISE EXCEPTION 'ÉCHEC : aura modifiable';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'ok : aura non modifiable directement'; END;
  BEGIN PERFORM * FROM jeu_explications; RAISE EXCEPTION 'ÉCHEC : scores lisibles';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'ok : scores non lisibles directement'; END;
  BEGIN PERFORM jeu_crediter(auth.uid(), NULL, NULL, NULL, 999); RAISE EXCEPTION 'ÉCHEC : crédit appelable';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'ok : crédit non appelable'; END;
END $$;
RESET ROLE;

ROLLBACK;
