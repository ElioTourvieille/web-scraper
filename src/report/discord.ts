import type { CategoryCount, TagFrequency } from '../fab/types';

const WEBHOOK_URL = process.env.DISCORD_WEBHOOK_URL ?? '';

export interface CategoryAnalysis {
  category: CategoryCount;
  tags: TagFrequency[];
  sampleSize: number;
}

function icon(count: number, total: number): string {
  const ratio = total > 0 ? count / total : 0;
  if (ratio > 0.12) return '🔴';
  if (ratio > 0.04) return '🟡';
  return '🟢';
}

function fmt(n: number): string {
  return n >= 1000 ? `${(n / 1000).toFixed(n >= 10_000 ? 0 : 1)}K` : String(n);
}

function fmtPrice(p: number | null): string {
  return p !== null ? `$${p.toFixed(0)}` : '–';
}

function buildEmbed(
  categoryCounts: CategoryCount[],
  analyses: CategoryAnalysis[],
  date: string,
) {
  const fields: Array<{ name: string; value: string; inline?: boolean }> = [];

  // Niveau 1 : compteurs par type de listing
  const group3d = categoryCounts.filter((c) => c.listingType === '3d-model')
    .sort((a, b) => b.count - a.count);
  const groupMat = categoryCounts.filter((c) => c.listingType === 'material')
    .sort((a, b) => b.count - a.count);

  const total3d = group3d.reduce((s, c) => s + c.count, 0);
  const totalMat = groupMat.reduce((s, c) => s + c.count, 0);

  if (group3d.length) {
    fields.push({
      name: `🗿 3D Models (${fmt(total3d)} total)`,
      value: group3d
        .map((c) => `${icon(c.count, total3d)} **${c.label}** — ${fmt(c.count)}`)
        .join('\n'),
    });
  }

  if (groupMat.length) {
    fields.push({
      name: `🎨 Materials & Textures (${fmt(totalMat)} total)`,
      value: groupMat
        .map((c) => `${icon(c.count, totalMat)} **${c.label}** — ${fmt(c.count)}`)
        .join('\n'),
    });
  }

  // Niveau 2 : top/flop tags par catégorie analysée
  for (const { category, tags, sampleSize } of analyses) {
    if (!tags.length) continue;

    const TOP = 5;
    const top = tags.slice(0, TOP);
    const flop = tags.slice(-TOP).reverse();

    const topLines = top
      .map((t) => `🔴 **${t.tag}** (${t.count}/${sampleSize} listings, moy. ${fmtPrice(t.avgPriceUsd)})`)
      .join('\n');

    const flopLines = flop
      .map((t) => `🟢 **${t.tag}** (${t.count}/${sampleSize}, moy. ${fmtPrice(t.avgPriceUsd)})`)
      .join('\n');

    fields.push({
      name: `🔍 ${category.label} — types d'objets (échantillon ${sampleSize})`,
      value:
        `**À éviter (sur-représentés) :**\n${topLines}\n\n` +
        `**Niches à explorer :**\n${flopLines}`,
    });
  }

  return {
    username: 'Fab Watcher',
    embeds: [
      {
        title: `📊 Rapport Fab.com — ${date}`,
        color: 0x5865f2,
        fields,
        footer: { text: 'fab-scraper · github.com' },
      },
    ],
  };
}

export async function sendReport(
  categoryCounts: CategoryCount[],
  analyses: CategoryAnalysis[],
): Promise<void> {
  if (!WEBHOOK_URL) throw new Error('Missing DISCORD_WEBHOOK_URL');

  const date = new Date().toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const payload = buildEmbed(categoryCounts, analyses, date);

  const resp = await fetch(WEBHOOK_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!resp.ok) {
    const body = await resp.text();
    throw new Error(`Discord webhook error ${resp.status}: ${body}`);
  }

  console.log('[discord] Report sent ✓');
}
