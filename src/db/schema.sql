-- ============================================================
-- Fab.com Scraper — Schéma Supabase
-- À coller dans l'éditeur SQL de Supabase (Database > SQL Editor)
-- ============================================================

-- Niveau 1 : compteurs historiques par catégorie
CREATE TABLE IF NOT EXISTS category_counts (
  id          BIGSERIAL PRIMARY KEY,
  slug        TEXT        NOT NULL,
  label       TEXT        NOT NULL,
  listing_type TEXT       NOT NULL, -- '3d-model' | 'material'
  count       INTEGER     NOT NULL,
  scraped_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cat_counts_slug
  ON category_counts (slug, listing_type, scraped_at DESC);

-- Niveau 2 : listings bruts (dédupliqués par uid)
CREATE TABLE IF NOT EXISTS listings (
  uid           TEXT        PRIMARY KEY,
  title         TEXT        NOT NULL,
  tags          TEXT[]      NOT NULL DEFAULT '{}',
  price_usd     NUMERIC,              -- NULL = gratuit
  is_free       BOOLEAN     NOT NULL DEFAULT false,
  category_slug TEXT        NOT NULL,
  listing_type  TEXT        NOT NULL,
  seller_name   TEXT        NOT NULL DEFAULT '',
  avg_rating    NUMERIC     NOT NULL DEFAULT 0,
  rating_count  INTEGER     NOT NULL DEFAULT 0,
  published_at  TIMESTAMPTZ,
  first_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_listings_category
  ON listings (category_slug, listing_type);

CREATE INDEX IF NOT EXISTS idx_listings_tags
  ON listings USING GIN (tags);

CREATE INDEX IF NOT EXISTS idx_listings_price
  ON listings (category_slug, price_usd);

-- Vue agrégée : fréquence des tags par catégorie (pour le rapport)
CREATE OR REPLACE VIEW tag_frequency AS
SELECT
  category_slug,
  listing_type,
  tag,
  COUNT(*)                                                        AS occurrence_count,
  ROUND(AVG(price_usd) FILTER (WHERE price_usd > 0), 2)         AS avg_price_usd,
  MIN(price_usd) FILTER (WHERE price_usd > 0)                   AS min_price_usd,
  MAX(price_usd)                                                 AS max_price_usd,
  COUNT(*) FILTER (WHERE is_free)                                AS free_count
FROM listings, UNNEST(tags) AS tag
GROUP BY category_slug, listing_type, tag;
