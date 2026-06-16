import type { FabListing, TagFrequency } from '../fab/types';

// Tags génériques à exclure de l'analyse (trop peu informatifs)
const EXCLUDED_TAGS = new Set([
  'pbr', 'gameready', 'game-ready', 'lowpoly', 'low-poly', 'highpoly',
  'realistic', 'modular', 'rigged', 'animated', 'blender', 'pack',
  'collection', 'bundle', 'set', 'unreal', 'unity', 'fbx', 'obj',
  'textures', 'texture', '4k', '8k', 'hd', 'uhd',
]);

export function computeTagFrequency(listings: FabListing[]): TagFrequency[] {
  const tagMap = new Map<string, { count: number; prices: number[] }>();

  for (const listing of listings) {
    for (const rawTag of listing.tags) {
      const tag = rawTag.toLowerCase().trim();
      if (!tag || EXCLUDED_TAGS.has(tag)) continue;

      const entry = tagMap.get(tag) ?? { count: 0, prices: [] };
      entry.count++;
      if (!listing.isFree && listing.priceUsd !== null && listing.priceUsd > 0) {
        entry.prices.push(listing.priceUsd);
      }
      tagMap.set(tag, entry);
    }
  }

  return Array.from(tagMap.entries())
    .map(([tag, { count, prices }]) => ({
      tag,
      count,
      avgPriceUsd:
        prices.length > 0
          ? Math.round((prices.reduce((a, b) => a + b, 0) / prices.length) * 100) / 100
          : null,
    }))
    .sort((a, b) => b.count - a.count);
}
