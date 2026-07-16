import "server-only";
import type { Product, ProductDetail } from "./types";
import { tagProduct } from "./product-tags";

const CATALOG_API_URL =
  process.env.CATALOG_API_URL || "https://sheets-api.arimohino.workers.dev";

const TIMEOUT_MS = 5000;

async function fetchWithTimeout(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

export async function searchProducts(
  q: string,
  limit = 10
): Promise<Product[]> {
  const trimmed = q.trim();
  if (!trimmed) return [];

  const clampedLimit = Math.max(1, Math.min(10, limit));
  const url = `${CATALOG_API_URL}/products/search?q=${encodeURIComponent(
    trimmed
  )}&limit=${clampedLimit}`;

  const res = await fetchWithTimeout(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`Search failed: ${res.status}`);

  const json = await res.json();
  if (!json?.ok || !Array.isArray(json.data)) return [];
  return json.data as Product[];
}

export async function getStock(
  barcode?: string,
  nama?: string
): Promise<ProductDetail | null> {
  if (!barcode && !nama) return null;

  const params = new URLSearchParams();
  if (barcode) params.set("barcode", barcode);
  else if (nama) params.set("nama", nama);

  const url = `${CATALOG_API_URL}/stock?${params.toString()}`;
  const res = await fetchWithTimeout(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`Stock check failed: ${res.status}`);

  const json = await res.json();
  if (!json?.ok || !json.data) return null;
  return json.data as ProductDetail;
}

/**
 * Fetch stock detail for a product while preserving catalog fields
 * (e.g. harga, brand) that the stock endpoint does not return.
 */
export async function getProductDetail(
  product: Product
): Promise<ProductDetail | null> {
  const detail = await getStock(product.barcode);
  if (!detail) return null;
  return {
    ...product,
    ...detail,
    harga: product.harga,
    brand: product.brand,
    nama: product.nama,
    barcode: product.barcode,
  };
}

/**
 * Find products similar to the seed, excluding the seed itself.
 * Tries brand first, then keywords from the product name.
 * Returns up to `limit` candidates that have stock > 0.
 */
export async function findSimilarProducts(
  seed: Product,
  limit = 5
): Promise<Product[]> {
  const keywords = extractNameKeywords(seed.nama);
  const queries = seed.brand ? [seed.brand, ...keywords] : keywords;
  const seedCategory = tagProduct(seed).category;
  const brandWords = new Set(extractNameKeywords(seed.brand ?? ""));
  const similarityKeywords = keywords.filter((keyword) => !brandWords.has(keyword));

  const candidates = new Map<string, Product>();
  for (const q of queries) {
    if (candidates.size >= limit) break;
    try {
      const results = await searchProducts(q, limit + 2);
      for (const p of results) {
        if (p.barcode === seed.barcode) continue;
        if (p.total_stok <= 0) continue;
        const sameCategory =
          seedCategory !== "other" && tagProduct(p).category === seedCategory;
        const sharesNameKeyword = similarityKeywords.some((keyword) =>
          p.nama.toLowerCase().includes(keyword)
        );
        if (!sameCategory && !sharesNameKeyword) continue;
        if (!candidates.has(p.barcode)) {
          candidates.set(p.barcode, p);
        }
      }
    } catch (err) {
      console.error("[catalog-api] similar search error for", q, err);
    }
  }

  return Array.from(candidates.values()).slice(0, limit);
}

function extractNameKeywords(nama: string): string[] {
  const words = nama
    .toLowerCase()
    .replace(/[^\w\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 4);

  // Sort by length descending to prefer meaningful keywords
  const sorted = [...new Set(words)].sort((a, b) => b.length - a.length);
  return sorted.slice(0, 3);
}
