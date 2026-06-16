export interface FabListing {
  uid: string;
  title: string;
  tags: string[];
  priceUsd: number | null; // null = gratuit
  isFree: boolean;
  categorySlug: string;
  listingType: string;
  sellerName: string;
  avgRating: number;
  ratingCount: number;
  publishedAt: string;
}

export interface CategoryCount {
  slug: string;
  label: string;
  listingType: string;
  count: number;
}

export interface TagFrequency {
  tag: string;
  count: number;
  avgPriceUsd: number | null;
}

// Structure brute retournée par /i/listings/search
export interface RawSearchResult {
  uid: string;
  title: string;
  tags: Array<{ name: string; slug: string }>;
  startingPrice: { price: number; offerId: string } | null;
  isFree: boolean;
  category: { slug: string; name: string; path: string };
  listingType: string;
  publishedAt: string;
  user: { sellerName: string };
  ratings: { averageRating: number; total: number };
}

export interface RawSearchResponse {
  results: RawSearchResult[];
  next: string | null;
  cursors: { next: string | null; previous: string | null };
}
