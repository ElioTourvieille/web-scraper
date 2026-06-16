import { chromium } from 'playwright-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';
import type { Browser, Page } from 'playwright';
import type { FabListing, CategoryCount, RawSearchResponse } from './types';

chromium.use(StealthPlugin());

const BASE_URL = 'https://www.fab.com';
const API_BASE = `${BASE_URL}/i`;
const PAGE_SIZE = 40;
const REQUEST_DELAY_MS = 600;

export class FabClient {
  private browser: Browser | null = null;
  private page: Page | null = null;

  async init(): Promise<void> {
    this.browser = await (chromium as any).launch({
      headless: true,
      args: ['--no-sandbox', '--disable-dev-shm-usage'],
    });

    const context = await this.browser!.newContext({
      userAgent:
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
      viewport: { width: 1440, height: 900 },
      locale: 'en-US',
    });

    this.page = await context.newPage();

    console.log('[fab] Loading home page to establish session...');
    await this.page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 30_000 });
    await this.page.waitForTimeout(5_000);

    const title = await this.page.title();
    if (title === 'Just a moment...') {
      throw new Error('Cloudflare challenge not resolved — stealth plugin may need update.');
    }
    console.log('[fab] Session established ✓');
  }

  // Appel API depuis le contexte de la page (cookies CF inclus)
  private async fetchApi<T>(path: string): Promise<T> {
    if (!this.page) throw new Error('FabClient not initialized — call init() first');

    return this.page.evaluate(
      async ([url]: [string]) => {
        const resp = await fetch(url, {
          credentials: 'include',
          headers: { Accept: 'application/json' },
        });
        if (!resp.ok) throw new Error(`HTTP ${resp.status} on ${url}`);
        return resp.json() as unknown as T;
      },
      [`${API_BASE}${path}`] as [string],
    );
  }

  // Niveau 1 : compteurs par catégorie depuis les liens de navigation
  async getCategoryCounts(): Promise<CategoryCount[]> {
    if (!this.page) throw new Error('FabClient not initialized');

    const raw = await this.page.evaluate(() => {
      const results: Array<{ href: string; text: string }> = [];
      document.querySelectorAll<HTMLAnchorElement>('a[href*="/category/"]').forEach((a) => {
        const text = a.textContent?.trim() ?? '';
        const href = a.getAttribute('href') ?? '';
        if (text && href) results.push({ href, text });
      });
      return results;
    });

    const counts: CategoryCount[] = [];
    const seen = new Set<string>();

    for (const { href, text } of raw) {
      // href = "/category/3d-model/weapons-combat" ou "/category/material/nature-terrain"
      const parts = href.replace('/category/', '').split('/');
      const rootType = parts[0]; // "3d-model" | "material"
      const subSlug = parts[1];  // "weapons-combat" etc.
      if (!subSlug || seen.has(subSlug)) continue;

      // Texte = "Weapons & Combat18K" — extrait le compteur suffixé
      const match = text.match(/^(.*?)(\d[\d.,]+[KM]?)$/);
      if (!match) continue;

      const label = match[1].trim();
      const countRaw = match[2].replace(',', '');
      let count = 0;
      if (countRaw.endsWith('K')) count = Math.round(parseFloat(countRaw) * 1_000);
      else if (countRaw.endsWith('M')) count = Math.round(parseFloat(countRaw) * 1_000_000);
      else count = parseInt(countRaw, 10);

      if (!count || !label) continue;

      counts.push({
        slug: subSlug,
        label,
        listingType: rootType === 'material' ? 'material' : '3d-model',
        count,
      });
      seen.add(subSlug);
    }

    return counts;
  }

  // Niveau 2 : listings paginés pour une catégorie
  async getListings(
    categorySlug: string,
    listingType: string,
    maxPages = 5,
  ): Promise<FabListing[]> {
    const listings: FabListing[] = [];
    let cursor: string | null = null;

    console.log(`[fab] Fetching listings for "${categorySlug}" (max ${maxPages} pages × ${PAGE_SIZE})...`);

    for (let page = 0; page < maxPages; page++) {
      const cursorParam = cursor ? `&cursor=${encodeURIComponent(cursor)}` : '';
      const path = `/listings/search?categories=${categorySlug}&listing_types=${listingType}&count=${PAGE_SIZE}&sort_by=-relevance${cursorParam}`;

      let response: RawSearchResponse;
      try {
        response = await this.fetchApi<RawSearchResponse>(path);
      } catch (err) {
        console.warn(`[fab] Page ${page + 1} failed: ${err}`);
        break;
      }

      if (!response.results?.length) break;

      for (const r of response.results) {
        listings.push({
          uid: r.uid,
          title: r.title,
          tags: r.tags.map((t) => t.name),
          priceUsd: r.isFree || !r.startingPrice ? null : r.startingPrice.price,
          isFree: r.isFree,
          categorySlug,
          listingType,
          sellerName: r.user?.sellerName ?? '',
          avgRating: r.ratings?.averageRating ?? 0,
          ratingCount: r.ratings?.total ?? 0,
          publishedAt: r.publishedAt,
        });
      }

      cursor = response.cursors?.next ?? null;
      if (!cursor) break;

      await this.page!.waitForTimeout(REQUEST_DELAY_MS);
    }

    console.log(`[fab] → ${listings.length} listings collected for "${categorySlug}"`);
    return listings;
  }

  async close(): Promise<void> {
    await this.browser?.close();
    this.browser = null;
    this.page = null;
  }
}
