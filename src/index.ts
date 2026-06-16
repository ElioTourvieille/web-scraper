import { FabClient } from './fab/client';
import { CATEGORIES, ANALYSIS_TARGETS } from './fab/categories';
import { saveCategoryCounts, upsertListings } from './db/client';
import { computeTagFrequency } from './analysis/aggregate';
import { sendReport, type CategoryAnalysis } from './report/discord';

// Nombre de pages de listings à scraper par catégorie analysée
// 5 pages × 40 = 200 listings — bon équilibre représentativité / temps
const MAX_PAGES_PER_CATEGORY = 5;

async function main(): Promise<void> {
  console.log('=== Fab.com Scraper — démarrage ===');
  const startAt = Date.now();

  const client = new FabClient();
  await client.init();

  // ── Niveau 1 : compteurs par catégorie ─────────────────────────
  console.log('\n[1/3] Récupération des compteurs de catégories...');
  const categoryCounts = await client.getCategoryCounts();
  console.log(`  → ${categoryCounts.length} catégories trouvées`);
  categoryCounts.forEach((c) =>
    console.log(`     ${c.listingType.padEnd(10)} ${c.label.padEnd(35)} ${c.count.toLocaleString()}`),
  );

  await saveCategoryCounts(categoryCounts);

  // ── Niveau 2 : listings + tags pour les catégories cibles ──────
  console.log('\n[2/3] Scraping des listings pour l\'analyse par mots-clés...');
  const analyses: CategoryAnalysis[] = [];

  for (const target of ANALYSIS_TARGETS) {
    const listings = await client.getListings(
      target.slug,
      target.listingType,
      MAX_PAGES_PER_CATEGORY,
    );

    if (listings.length > 0) {
      await upsertListings(listings);

      const tags = computeTagFrequency(listings);
      const categoryCount = categoryCounts.find((c) => c.slug === target.slug) ?? {
        slug: target.slug,
        label: target.label,
        listingType: target.listingType,
        count: listings.length,
      };

      analyses.push({ category: categoryCount, tags, sampleSize: listings.length });
      console.log(`  → Top tags pour "${target.label}": ${tags.slice(0, 5).map((t) => t.tag).join(', ')}`);
    }
  }

  await client.close();

  // ── Niveau 3 : rapport Discord ─────────────────────────────────
  console.log('\n[3/3] Envoi du rapport sur Discord...');
  await sendReport(categoryCounts, analyses);

  const elapsed = Math.round((Date.now() - startAt) / 1000);
  console.log(`\n=== Terminé en ${elapsed}s ===`);
}

main().catch((err) => {
  console.error('FATAL:', err);
  process.exit(1);
});
