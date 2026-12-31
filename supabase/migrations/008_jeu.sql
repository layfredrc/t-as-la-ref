-- ============================================================
-- Migration 008 — Le jeu « T'as la ref ? » : réponses, explications, aura
-- À exécuter dans le Supabase SQL Editor, après 007_media_types.sql
--
-- N'ajoute que des tables et des fonctions `jeu_*` : aucune table existante
-- n'est modifiée, le site d'avant le jeu continue de tourner à l'identique.
--
-- Les tables ne sont lisibles ni modifiables depuis le navigateur (RLS sans
-- aucune policy). Tout passe par les fonctions ci-dessous, qui portent les
-- règles : première réponse seulement, jamais de vote pour soi, scores cachés
-- avant d'avoir répondu, aura calculée ici et nulle part ailleurs.
-- ============================================================

BEGIN;

-- ── Tables ───────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS jeu_explications (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ref_id       UUID NOT NULL REFERENCES refs(id) ON DELETE CASCADE,
  auteur_id    UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  texte        TEXT NOT NULL CHECK (char_length(texte) BETWEEN 1 AND 160),
  -- `casse` : 50 aura perdus. `masquee` : trois signalements, à relire.
  statut       TEXT NOT NULL DEFAULT 'active' CHECK (statut IN ('active', 'casse', 'masquee')),
  -- Aiguille « capté » (ceux qui n'avaient pas la ref) et « zinzin » (les autres).
  capte_oui    INT NOT NULL DEFAULT 0,
  capte_juges  INT NOT NULL DEFAULT 0,
  zinzin_oui   INT NOT NULL DEFAULT 0,
  zinzin_juges INT NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Une explication par personne et par ref ; une « à la casse » peut être remplacée.
CREATE UNIQUE INDEX IF NOT EXISTS idx_jeu_explications_une_par_ref
  ON jeu_explications (ref_id, auteur_id) WHERE statut <> 'casse';
CREATE INDEX IF NOT EXISTS idx_jeu_explications_auteur ON jeu_explications (auteur_id);

-- La clé primaire fait la règle « seule la première réponse compte ».
CREATE TABLE IF NOT EXISTS jeu_reponses (
  user_id    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  ref_id     UUID NOT NULL REFERENCES refs(id) ON DELETE CASCADE,
  statut     TEXT NOT NULL CHECK (statut IN ('avait', 'captee', 'perdue')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, ref_id)
);
CREATE INDEX IF NOT EXISTS idx_jeu_reponses_ref ON jeu_reponses (ref_id, created_at);

CREATE TABLE IF NOT EXISTS jeu_jugements (
  user_id        UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  explication_id UUID NOT NULL REFERENCES jeu_explications(id) ON DELETE CASCADE,
  axe            TEXT NOT NULL CHECK (axe IN ('capte', 'zinzin')),
  oui            BOOLEAN NOT NULL,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, explication_id)
);
CREATE INDEX IF NOT EXISTS idx_jeu_jugements_explication ON jeu_jugements (explication_id);

-- Le solde d'aura est la somme de ce journal : annuler un gain, c'est retirer sa ligne.
CREATE TABLE IF NOT EXISTS jeu_aura (
  id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id        UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  source_id      UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ref_id         UUID REFERENCES refs(id) ON DELETE SET NULL,
  -- Vide pour le bonus de celui qui a ramené la ref.
  explication_id UUID REFERENCES jeu_explications(id) ON DELETE SET NULL,
  montant        INT NOT NULL,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_jeu_aura_user ON jeu_aura (user_id, source_id, created_at);
CREATE INDEX IF NOT EXISTS idx_jeu_aura_explication ON jeu_aura (explication_id);

CREATE TABLE IF NOT EXISTS jeu_signalements (
  user_id        UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  explication_id UUID NOT NULL REFERENCES jeu_explications(id) ON DELETE CASCADE,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, explication_id)
);

-- Jusqu'où chacun a déjà vu ce que ses explications ont rapporté.
CREATE TABLE IF NOT EXISTS jeu_visites (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  vu_le   TIMESTAMPTZ NOT NULL
);

ALTER TABLE jeu_explications ENABLE ROW LEVEL SECURITY;
ALTER TABLE jeu_reponses     ENABLE ROW LEVEL SECURITY;
ALTER TABLE jeu_jugements    ENABLE ROW LEVEL SECURITY;
ALTER TABLE jeu_aura         ENABLE ROW LEVEL SECURITY;
ALTER TABLE jeu_signalements ENABLE ROW LEVEL SECURITY;
ALTER TABLE jeu_visites      ENABLE ROW LEVEL SECURITY;

-- Supabase ouvre les nouvelles tables à `anon` et `authenticated` par défaut.
REVOKE ALL ON jeu_explications, jeu_reponses, jeu_jugements, jeu_aura, jeu_signalements, jeu_visites
  FROM PUBLIC, anon, authenticated;

-- ── Aides internes ───────────────────────────────────────────

-- `users` n'est pas dans ces migrations : comparaison en texte, sans supposer
-- le type de sa clé.
CREATE OR REPLACE FUNCTION jeu_pseudo(p_user UUID)
RETURNS TEXT LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE(
    (SELECT NULLIF(u.username, '') FROM users u WHERE u.id::text = p_user::text LIMIT 1),
    'anonyme'
  );
$$;

/*
  Écrit un mouvement d'aura en respectant les plafonds : une même personne
  rapporte au plus 30 aura par jour à quelqu'un, et lui en coûte au plus 15.
*/
CREATE OR REPLACE FUNCTION jeu_crediter(
  p_user UUID, p_source UUID, p_ref UUID, p_explication UUID, p_montant INT
) RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  deja INT;
  montant_final INT;
BEGIN
  IF p_user IS NULL OR p_user = p_source THEN RETURN; END IF;

  SELECT COALESCE(SUM(a.montant), 0) INTO deja
  FROM jeu_aura a
  WHERE a.user_id = p_user AND a.source_id = p_source
    AND a.created_at > NOW() - INTERVAL '1 day'
    AND SIGN(a.montant) = SIGN(p_montant);

  montant_final := CASE
    WHEN p_montant > 0 THEN LEAST(p_montant, 30 - deja)
    ELSE GREATEST(p_montant, -15 - deja)
  END;
  IF montant_final = 0 OR SIGN(montant_final) <> SIGN(p_montant) THEN RETURN; END IF;

  INSERT INTO jeu_aura (user_id, source_id, ref_id, explication_id, montant)
  VALUES (p_user, p_source, p_ref, p_explication, montant_final);
END;
$$;

-- ── Tirer une partie ─────────────────────────────────────────

/*
  Des refs en vidéo, jamais déjà jouées, verticales d'abord. Avec `p_slugs`,
  exactement ces refs-là et dans cet ordre (lien direct ou défi d'un pote).

  Les explications partent sans auteur ni score, pour qu'on juge à l'aveugle :
  - `essais` : jusqu'à trois, la plus claire d'abord, dont toujours une fraîche ;
  - `duel` : une installée contre une fraîche, dans un ordre au hasard.

  `p_vues` : débuts d'identifiants (8 caractères) déjà joués sans compte.
*/
CREATE OR REPLACE FUNCTION jeu_tirer(
  p_limite INT DEFAULT 6, p_vues TEXT[] DEFAULT '{}', p_slugs TEXT[] DEFAULT NULL
) RETURNS JSONB LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = public AS $$
  WITH tirees AS (
    SELECT r.*,
      CASE WHEN p_slugs IS NOT NULL THEN ARRAY_POSITION(p_slugs, r.slug)
      ELSE ROW_NUMBER() OVER (ORDER BY
        (r.media_type = 'tiktok' OR r.media_url LIKE '%/shorts/%') DESC,
        EXISTS (SELECT 1 FROM jeu_explications e WHERE e.ref_id = r.id AND e.statut = 'active') DESC,
        RANDOM()
      ) END AS rang
    FROM refs r
    WHERE r.status = 'published'
      AND r.media_type IN ('youtube', 'tiktok', 'video')
      AND CASE WHEN p_slugs IS NOT NULL THEN r.slug = ANY (p_slugs)
      ELSE LEFT(r.id::text, 8) <> ALL (COALESCE(p_vues, '{}'))
        AND r.auteur_id IS DISTINCT FROM auth.uid()
        AND NOT EXISTS (
          SELECT 1 FROM jeu_reponses d WHERE d.ref_id = r.id AND d.user_id = auth.uid()
        )
      END
    ORDER BY rang
    LIMIT LEAST(GREATEST(p_limite, 1), 20)
  )
  SELECT COALESCE(JSONB_AGG(JSONB_BUILD_OBJECT(
    'id', t.id,
    'slug', t.slug,
    'titre', t.titre,
    'media_url', t.media_url,
    'media_type', t.media_type,
    'contexte', t.contexte,
    'par_toi', COALESCE(t.auteur_id = auth.uid(), FALSE),
    'statut', (SELECT d.statut FROM jeu_reponses d WHERE d.ref_id = t.id AND d.user_id = auth.uid()),
    'deja_expliquee', EXISTS (
      SELECT 1 FROM jeu_explications e
      WHERE e.ref_id = t.id AND e.auteur_id = auth.uid() AND e.statut <> 'casse'
    ),
    'essais', cartes.essais,
    'duel', cartes.duel
  ) ORDER BY t.rang), '[]')
  FROM tirees t
  CROSS JOIN LATERAL (
    WITH dispo AS (
      SELECT e.id, e.texte,
        -- Moyenne lissée : une explication à 1 sur 1 ne passe pas devant une à 40 sur 50.
        ROW_NUMBER() OVER (ORDER BY (e.capte_oui + 1.0) / (e.capte_juges + 2) DESC, e.capte_juges DESC, e.id) AS claire,
        ROW_NUMBER() OVER (ORDER BY (e.zinzin_oui + 1.0) / (e.zinzin_juges + 2) DESC, e.zinzin_juges DESC, e.id) AS zinzin,
        ROW_NUMBER() OVER (ORDER BY e.capte_juges + e.zinzin_juges, e.created_at DESC, e.id) AS fraiche
      FROM jeu_explications e
      WHERE e.ref_id = t.id AND e.statut = 'active' AND e.auteur_id IS DISTINCT FROM auth.uid()
    ),
    -- La plus fraîche prend la deuxième place, sauf si elle est déjà première.
    trois AS (
      SELECT d.id, d.texte,
        CASE WHEN d.claire = 1 THEN 1 WHEN d.fraiche = 1 THEN 2 ELSE 2 + d.claire END AS place
      FROM dispo d ORDER BY place LIMIT 3
    ),
    installee AS (SELECT d.id, d.texte FROM dispo d ORDER BY d.zinzin LIMIT 1),
    rivale AS (
      SELECT d.id, d.texte FROM dispo d
      WHERE d.id <> (SELECT i.id FROM installee i) ORDER BY d.fraiche LIMIT 1
    ),
    deux AS (
      SELECT x.id, x.texte, RANDOM() AS place
      FROM (SELECT * FROM installee UNION ALL SELECT * FROM rivale) x
    )
    SELECT
      (SELECT COALESCE(JSONB_AGG(JSONB_BUILD_OBJECT('id', x.id, 'texte', x.texte) ORDER BY x.place), '[]') FROM trois x) AS essais,
      (SELECT COALESCE(JSONB_AGG(JSONB_BUILD_OBJECT('id', x.id, 'texte', x.texte) ORDER BY x.place), '[]') FROM deux x) AS duel
  ) cartes;
$$;

-- ── Répondre ─────────────────────────────────────────────────

/*
  `p_jugements` : [{ "id": explication, "oui": bool }].
  - statut `avait` : l'aiguille zinzin, une ou deux explications, aucune aura ;
  - `captee` / `perdue` : l'aiguille capté, jusqu'à trois, et l'aura suit.

  Renvoie FALSE si la ref avait déjà une réponse : rien ne bouge alors.
*/
CREATE OR REPLACE FUNCTION jeu_repondre(p_ref UUID, p_statut TEXT, p_jugements JSONB DEFAULT '[]')
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  moi UUID := auth.uid();
  proprio UUID;
  a_compris BOOLEAN := FALSE;
  mon_axe TEXT := CASE WHEN p_statut = 'avait' THEN 'zinzin' ELSE 'capte' END;
  j RECORD;
  bilan INT;
BEGIN
  IF moi IS NULL THEN RAISE EXCEPTION 'non_connecte'; END IF;
  IF p_statut IS NULL OR p_statut NOT IN ('avait', 'captee', 'perdue') THEN
    RAISE EXCEPTION 'statut_invalide';
  END IF;
  IF p_jugements IS NULL OR JSONB_TYPEOF(p_jugements) <> 'array'
     OR JSONB_ARRAY_LENGTH(p_jugements) > (CASE WHEN p_statut = 'avait' THEN 2 ELSE 3 END) THEN
    RAISE EXCEPTION 'jugements_invalides';
  END IF;
  -- Un seul « oui » par réponse, et il doit coller au statut annoncé.
  SELECT COUNT(*) FILTER (WHERE (x->>'oui')::boolean) INTO bilan
  FROM JSONB_ARRAY_ELEMENTS(p_jugements) x;
  IF bilan > 1 OR (p_statut = 'perdue' AND bilan > 0)
     OR (p_statut = 'captee' AND bilan = 0 AND JSONB_ARRAY_LENGTH(p_jugements) > 0) THEN
    RAISE EXCEPTION 'jugements_invalides';
  END IF;

  SELECT r.auteur_id INTO proprio FROM refs r WHERE r.id = p_ref AND r.status = 'published';
  IF NOT FOUND THEN RAISE EXCEPTION 'ref_introuvable'; END IF;
  IF proprio = moi THEN RAISE EXCEPTION 'ta_ref'; END IF;

  -- Deux réponses simultanées de la même personne contourneraient les plafonds.
  PERFORM PG_ADVISORY_XACT_LOCK(HASHTEXTEXTENDED(moi::text, 0));

  INSERT INTO jeu_reponses (user_id, ref_id, statut) VALUES (moi, p_ref, p_statut)
  ON CONFLICT DO NOTHING;
  IF NOT FOUND THEN RETURN FALSE; END IF;

  -- Verrou dans un ordre fixe : deux joueurs sur la même ref ne se bloquent pas.
  FOR j IN
    SELECT e.id, e.auteur_id, v.oui
    FROM jeu_explications e
    JOIN (
      SELECT (x->>'id')::uuid AS id, BOOL_OR(COALESCE((x->>'oui')::boolean, FALSE)) AS oui
      FROM JSONB_ARRAY_ELEMENTS(p_jugements) x GROUP BY 1
    ) v ON v.id = e.id
    WHERE e.ref_id = p_ref AND e.statut = 'active' AND e.auteur_id IS DISTINCT FROM moi
    ORDER BY e.id
    FOR UPDATE OF e
  LOOP
    INSERT INTO jeu_jugements (user_id, explication_id, axe, oui)
    VALUES (moi, j.id, mon_axe, j.oui);

    IF mon_axe = 'zinzin' THEN
      UPDATE jeu_explications SET zinzin_oui = zinzin_oui + j.oui::int, zinzin_juges = zinzin_juges + 1
      WHERE id = j.id;
      CONTINUE;
    END IF;

    UPDATE jeu_explications SET capte_oui = capte_oui + j.oui::int, capte_juges = capte_juges + 1
    WHERE id = j.id;
    a_compris := a_compris OR j.oui;
    PERFORM jeu_crediter(j.auteur_id, moi, p_ref, j.id, CASE WHEN j.oui THEN 10 ELSE -5 END);

    -- Une explication ne coûte jamais plus de 50 aura : arrivée là, elle sort du jeu.
    SELECT COALESCE(SUM(a.montant), 0) INTO bilan FROM jeu_aura a WHERE a.explication_id = j.id;
    IF bilan <= -50 THEN
      UPDATE jeu_explications SET statut = 'casse' WHERE id = j.id;
    END IF;
  END LOOP;

  -- Sans explication de la commu, c'est « La vraie histoire » qui a éclairé.
  IF p_statut = 'captee' AND (a_compris OR JSONB_ARRAY_LENGTH(p_jugements) = 0) THEN
    PERFORM jeu_crediter(proprio, moi, p_ref, NULL, 5);
  END IF;

  RETURN TRUE;
END;
$$;

-- ── Expliquer ────────────────────────────────────────────────

-- Une par ref, modifiable jusqu'au premier vote.
CREATE OR REPLACE FUNCTION jeu_expliquer(p_ref UUID, p_texte TEXT)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  moi UUID := auth.uid();
  propre TEXT := BTRIM(REGEXP_REPLACE(COALESCE(p_texte, ''), '\s+', ' ', 'g'));
  existante jeu_explications;
  nouvelle UUID;
BEGIN
  IF moi IS NULL THEN RAISE EXCEPTION 'non_connecte'; END IF;
  IF CHAR_LENGTH(propre) NOT BETWEEN 1 AND 160 THEN RAISE EXCEPTION 'texte_invalide'; END IF;
  IF NOT EXISTS (SELECT 1 FROM refs r WHERE r.id = p_ref AND r.status = 'published') THEN
    RAISE EXCEPTION 'ref_introuvable';
  END IF;

  SELECT * INTO existante FROM jeu_explications e
  WHERE e.ref_id = p_ref AND e.auteur_id = moi AND e.statut <> 'casse' FOR UPDATE;

  IF NOT FOUND THEN
    INSERT INTO jeu_explications (ref_id, auteur_id, texte) VALUES (p_ref, moi, propre)
    ON CONFLICT (ref_id, auteur_id) WHERE statut <> 'casse' DO UPDATE SET texte = EXCLUDED.texte
      WHERE jeu_explications.capte_juges + jeu_explications.zinzin_juges = 0
    RETURNING id INTO nouvelle;
    IF nouvelle IS NULL THEN RAISE EXCEPTION 'deja_jugee'; END IF;
    RETURN nouvelle;
  END IF;

  -- Renvoyer le même texte (reprise après une coupure réseau) n'est pas une erreur.
  IF existante.texte = propre THEN RETURN existante.id; END IF;
  IF existante.capte_juges + existante.zinzin_juges > 0 OR existante.statut = 'masquee' THEN
    RAISE EXCEPTION 'deja_jugee';
  END IF;
  UPDATE jeu_explications SET texte = propre WHERE id = existante.id;
  RETURN existante.id;
END;
$$;

-- ── La révélation ────────────────────────────────────────────

/*
  Les scores ne s'ouvrent qu'après la réponse. Sans compte, le serveur n'a pas
  de réponse à vérifier : c'est l'écran qui attend.
*/
CREATE OR REPLACE FUNCTION jeu_verdict(p_ref UUID)
RETURNS JSONB LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  moi UUID := auth.uid();
  r refs;
  joueurs INT;
  possesseurs INT;
BEGIN
  SELECT * INTO r FROM refs WHERE id = p_ref AND status = 'published';
  IF NOT FOUND THEN RAISE EXCEPTION 'ref_introuvable'; END IF;

  IF moi IS NOT NULL AND r.auteur_id IS DISTINCT FROM moi
     AND NOT EXISTS (SELECT 1 FROM jeu_reponses d WHERE d.ref_id = p_ref AND d.user_id = moi) THEN
    RAISE EXCEPTION 'pas_encore_repondu';
  END IF;

  SELECT COUNT(*), COUNT(*) FILTER (WHERE d.statut = 'avait') INTO joueurs, possesseurs
  FROM jeu_reponses d WHERE d.ref_id = p_ref;

  RETURN JSONB_BUILD_OBJECT(
    'joueurs', joueurs,
    -- En dessous de dix réponses, un pourcentage ne veut rien dire.
    'pourcent', CASE WHEN joueurs >= 10 THEN ROUND(100.0 * possesseurs / joueurs)::int END,
    'ramenee_par', CASE WHEN r.auteur_id IS NOT NULL THEN jeu_pseudo(r.auteur_id) END,
    'debat', COALESCE(r.comments_count, 0),
    'explications', (
      SELECT COALESCE(JSONB_AGG(JSONB_BUILD_OBJECT(
        'id', e.id,
        'texte', e.texte,
        'auteur', jeu_pseudo(e.auteur_id),
        'mienne', COALESCE(e.auteur_id = moi, FALSE),
        'casse', e.statut = 'casse',
        'capte', JSONB_BUILD_OBJECT('oui', e.capte_oui, 'juges', e.capte_juges),
        'zinzin', JSONB_BUILD_OBJECT('oui', e.zinzin_oui, 'juges', e.zinzin_juges),
        'mon_vote', (
          SELECT JSONB_BUILD_OBJECT('axe', v.axe, 'oui', v.oui)
          FROM jeu_jugements v WHERE v.explication_id = e.id AND v.user_id = moi
        )
      ) ORDER BY (e.zinzin_oui + 1.0) / (e.zinzin_juges + 2) DESC, e.capte_oui DESC, e.created_at), '[]')
      FROM jeu_explications e WHERE e.ref_id = p_ref AND e.statut <> 'masquee'
    )
  );
END;
$$;

-- ── Ce que tes explications ont rapporté ─────────────────────

/*
  Une ligne par personne passée sur une de mes explications ou de mes refs
  depuis ma dernière visite, avec l'aura exacte que ce passage a fait bouger.
  Au plus 30 lignes, les plus récentes ; `aura_nouvelle` et `total` couvrent tout.
*/
CREATE OR REPLACE FUNCTION jeu_passages()
RETURNS JSONB LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  moi UUID := auth.uid();
  depuis TIMESTAMPTZ;
BEGIN
  IF moi IS NULL THEN RAISE EXCEPTION 'non_connecte'; END IF;
  SELECT v.vu_le INTO depuis FROM jeu_visites v WHERE v.user_id = moi;
  depuis := COALESCE(depuis, '-infinity');

  RETURN (
    WITH touches AS (
      SELECT d.user_id, d.ref_id, d.statut, d.created_at,
        r.titre, r.slug, e.id AS explication_id, e.texte,
        e.capte_oui, e.capte_juges, e.zinzin_oui, e.zinzin_juges, v.axe, v.oui,
        (
          SELECT COALESCE(SUM(a.montant), 0) FROM jeu_aura a
          WHERE a.user_id = moi AND a.source_id = d.user_id AND a.ref_id = d.ref_id
        )::int AS aura
      FROM jeu_reponses d
      JOIN refs r ON r.id = d.ref_id
      LEFT JOIN LATERAL (
        SELECT v.axe, v.oui, e.id
        FROM jeu_jugements v JOIN jeu_explications e ON e.id = v.explication_id
        WHERE v.user_id = d.user_id AND e.ref_id = d.ref_id AND e.auteur_id = moi
        LIMIT 1
      ) v ON TRUE
      LEFT JOIN jeu_explications e ON e.id = v.id
      WHERE d.created_at > depuis AND d.user_id <> moi
        AND (r.auteur_id = moi OR v.id IS NOT NULL)
    )
    SELECT JSONB_BUILD_OBJECT(
      'aura', (SELECT COALESCE(SUM(a.montant), 0) FROM jeu_aura a WHERE a.user_id = moi),
      'aura_nouvelle', (SELECT COALESCE(SUM(t.aura), 0) FROM touches t),
      'total', (SELECT COUNT(*) FROM touches),
      'lignes', (
        SELECT COALESCE(JSONB_AGG(JSONB_BUILD_OBJECT(
          'cle', l.user_id::text || l.ref_id::text,
          'pseudo', jeu_pseudo(l.user_id),
          'quand', l.created_at,
          'statut', l.statut,
          'titre', l.titre,
          'slug', l.slug,
          'aura', l.aura,
          'explication', CASE WHEN l.explication_id IS NOT NULL THEN JSONB_BUILD_OBJECT(
            'id', l.explication_id, 'texte', l.texte, 'axe', l.axe, 'oui', l.oui,
            'capte', JSONB_BUILD_OBJECT('oui', l.capte_oui, 'juges', l.capte_juges),
            'zinzin', JSONB_BUILD_OBJECT('oui', l.zinzin_oui, 'juges', l.zinzin_juges)
          ) END
        ) ORDER BY l.created_at), '[]')
        FROM (SELECT * FROM touches ORDER BY created_at DESC LIMIT 30) l
      )
    )
  );
END;
$$;

-- `p_jusqua` : la dernière ligne montrée. Ce qui arrive pendant la scène reste à voir.
CREATE OR REPLACE FUNCTION jeu_marquer_vu(p_jusqua TIMESTAMPTZ)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'non_connecte'; END IF;
  INSERT INTO jeu_visites (user_id, vu_le) VALUES (auth.uid(), LEAST(p_jusqua, NOW()))
  ON CONFLICT (user_id) DO UPDATE SET vu_le = GREATEST(jeu_visites.vu_le, EXCLUDED.vu_le);
END;
$$;

-- ── Signaler ─────────────────────────────────────────────────

-- Trois comptes différents masquent l'explication, jusqu'à relecture.
CREATE OR REPLACE FUNCTION jeu_signaler(p_explication UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'non_connecte'; END IF;
  -- Verrouille l'explication : trois signalements simultanés se comptent bien.
  PERFORM 1 FROM jeu_explications e
  WHERE e.id = p_explication AND e.auteur_id IS DISTINCT FROM auth.uid() FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'explication_introuvable'; END IF;

  INSERT INTO jeu_signalements (user_id, explication_id) VALUES (auth.uid(), p_explication)
  ON CONFLICT DO NOTHING;
  IF (SELECT COUNT(*) FROM jeu_signalements s WHERE s.explication_id = p_explication) >= 3 THEN
    UPDATE jeu_explications SET statut = 'masquee' WHERE id = p_explication AND statut = 'active';
  END IF;
END;
$$;

-- ── Droits ───────────────────────────────────────────────────

REVOKE EXECUTE ON FUNCTION
  jeu_pseudo(UUID), jeu_crediter(UUID, UUID, UUID, UUID, INT),
  jeu_tirer(INT, TEXT[], TEXT[]), jeu_verdict(UUID),
  jeu_repondre(UUID, TEXT, JSONB), jeu_expliquer(UUID, TEXT),
  jeu_passages(), jeu_marquer_vu(TIMESTAMPTZ), jeu_signaler(UUID)
FROM PUBLIC, anon, authenticated;

-- On joue sans compte ; tout ce qui s'enregistre en demande un.
GRANT EXECUTE ON FUNCTION jeu_tirer(INT, TEXT[], TEXT[]), jeu_verdict(UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION
  jeu_repondre(UUID, TEXT, JSONB), jeu_expliquer(UUID, TEXT),
  jeu_passages(), jeu_marquer_vu(TIMESTAMPTZ), jeu_signaler(UUID)
TO authenticated;

COMMIT;
