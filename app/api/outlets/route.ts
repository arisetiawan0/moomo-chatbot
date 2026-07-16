import { searchProducts, getProductDetail } from "@/lib/catalog-api";
import { jsonResponse, preflightResponse } from "@/lib/cors";

export const dynamic = "force-dynamic";

const CACHE_TTL_MS = 10 * 60 * 1000;
const SEED_QUERIES = ["serum", "lotion", "wash"];

let cache: { outlets: string[]; at: number } | null = null;

async function fetchOutletNames(): Promise<string[]> {
  const names = new Set<string>();
  for (const q of SEED_QUERIES) {
    try {
      const products = await searchProducts(q, 2);
      for (const p of products) {
        const detail = await getProductDetail(p);
        if (detail) {
          Object.keys(detail.outlets).forEach((name) => names.add(name));
        }
        if (names.size > 0) break;
      }
    } catch {
      // coba seed berikutnya
    }
    if (names.size > 0) break;
  }
  return [...names].sort();
}

export async function GET() {
  if (cache && Date.now() - cache.at < CACHE_TTL_MS) {
    return jsonResponse({ ok: true, outlets: cache.outlets });
  }

  try {
    const outlets = await fetchOutletNames();
    if (outlets.length > 0) {
      cache = { outlets, at: Date.now() };
    }
    return jsonResponse({ ok: true, outlets });
  } catch (err) {
    console.error("[api/outlets] error", err);
    return jsonResponse({ ok: true, outlets: [] });
  }
}

export function OPTIONS() {
  return preflightResponse();
}
