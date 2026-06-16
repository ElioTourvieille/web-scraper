import { createClient } from '@supabase/supabase-js';
import type { FabListing, CategoryCount } from '../fab/types';

function getEnv(key: string): string {
  const val = process.env[key];
  if (!val) throw new Error(`Missing environment variable: ${key}`);
  return val;
}

const supabase = createClient(getEnv('SUPABASE_URL'), getEnv('SUPABASE_KEY'));

export async function saveCategoryCounts(counts: CategoryCount[]): Promise<void> {
  if (!counts.length) return;

  const rows = counts.map((c) => ({
    slug: c.slug,
    label: c.label,
    listing_type: c.listingType,
    count: c.count,
  }));

  const { error } = await supabase.from('category_counts').insert(rows);
  if (error) throw new Error(`DB saveCategoryCounts: ${error.message}`);

  console.log(`[db] Saved ${rows.length} category counts`);
}

export async function upsertListings(listings: FabListing[]): Promise<void> {
  if (!listings.length) return;

  // Supabase upsert par batch de 500 (limite recommandée)
  const BATCH = 500;
  for (let i = 0; i < listings.length; i += BATCH) {
    const batch = listings.slice(i, i + BATCH);

    const rows = batch.map((l) => ({
      uid: l.uid,
      title: l.title,
      tags: l.tags,
      price_usd: l.priceUsd,
      is_free: l.isFree,
      category_slug: l.categorySlug,
      listing_type: l.listingType,
      seller_name: l.sellerName,
      avg_rating: l.avgRating,
      rating_count: l.ratingCount,
      published_at: l.publishedAt || null,
      last_seen_at: new Date().toISOString(),
    }));

    const { error } = await supabase
      .from('listings')
      .upsert(rows, { onConflict: 'uid', ignoreDuplicates: false });

    if (error) throw new Error(`DB upsertListings batch ${i / BATCH + 1}: ${error.message}`);
  }

  console.log(`[db] Upserted ${listings.length} listings`);
}
