import "server-only";
import type {
  ConsultProfile,
  Product,
  ProductDetail,
  ProductListItem,
} from "./types";
import { searchProducts, getProductDetail } from "./catalog-api";
import { budgetRange, labelFor, labelsFor } from "./consultation-types";
import {
  tagProduct,
  containsAvoided,
  SAFE_CATEGORIES,
  type ProductCategory,
  type ProductTags,
} from "./product-tags";

function parseHarga(harga: string): number {
  return parseInt(harga.replace(/[^\d]/g, ""), 10) || 0;
}

/** Kata kunci pencarian katalog per concern */
const CONCERN_SEARCH_KEYWORDS: Record<string, string[]> = {
  jerawat: ["acne", "jerawat"],
  bekas_jerawat: ["niacinamide", "brightening", "scar"],
  kusam: ["brightening", "glow", "vitamin c"],
  komedo: ["charcoal", "pore", "salicylic"],
  flek: ["dark spot", "whitening", "brightening"],
  pori: ["pore", "clay"],
  kulit_kering: ["moisturizer", "hydrating", "ceramide"],
  minyak_berlebih: ["oil control", "matte", "acne"],
  bruntusan: ["centella", "cica", "acne"],
};

const BASIC_SEEDS = ["facial wash", "cleanser", "moisturizer", "sunscreen", "spf"];
const ROUTINE_EXTRA_SEEDS = ["serum", "toner"];

const RECOMMENDATION_LIMIT_MAP: Record<string, number> = {
  single: 1,
  basic_routine: 3,
  full_package: 5,
};

function getRecommendationLimit(recommendationType: string): number {
  return RECOMMENDATION_LIMIT_MAP[recommendationType] ?? RECOMMENDATION_LIMIT_MAP.single;
}

function searchSeeds(profile: ConsultProfile): string[] {
  const seeds = new Set<string>();

  if (profile.safeMode) {
    BASIC_SEEDS.forEach((s) => seeds.add(s));
    seeds.add("gentle");
    return [...seeds];
  }

  for (const c of profile.concerns) {
    (CONCERN_SEARCH_KEYWORDS[c] ?? []).forEach((k) => seeds.add(k));
  }

  const recType = profile.recommendationType;
  if (recType === "basic_routine" || recType === "full_package") {
    BASIC_SEEDS.forEach((s) => seeds.add(s));
  }
  if (recType === "full_package") {
    ROUTINE_EXTRA_SEEDS.forEach((s) => seeds.add(s));
  }
  if (seeds.size === 0) {
    ["serum", "moisturizer", "sunscreen"].forEach((s) => seeds.add(s));
  }
  return [...seeds];
}

interface ScoredProduct {
  product: Product;
  tags: ProductTags;
  score: number;
}

/** Skor deterministik sesuai profil konsultasi */
function scoreProduct(product: Product, profile: ConsultProfile): ScoredProduct {
  const tags = tagProduct(product);
  let score = 0;

  if (tags.isSkincare) score += 20;
  else score -= 40;

  if (profile.skinType && tags.skinTypes.includes(profile.skinType)) score += 30;

  const realConcerns = profile.concerns.filter((c) => c !== "none");
  if (realConcerns.some((c) => tags.concerns.includes(c))) score += 35;

  const range = budgetRange(profile.budget);
  const harga = parseHarga(product.harga);
  if (!range || (harga >= range.min && harga <= range.max)) score += 15;
  else if (range && harga > range.max * 1.5) score -= 20;

  if (product.total_stok > 0) score += 10;
  else score -= 50;

  if (containsAvoided(tags, profile.avoidedIngredients)) score -= 100;

  if (profile.safeMode) {
    if (tags.strongActive) score -= 60;
    if (SAFE_CATEGORIES.includes(tags.category)) score += 15;
  }

  return { product, tags, score };
}

function outletStock(
  detail: ProductDetail,
  selectedOutlet: string
): number | null {
  if (!selectedOutlet || selectedOutlet === "all" || selectedOutlet === "nearest") {
    return null;
  }
  const key = Object.keys(detail.outlets).find(
    (k) => k.toLowerCase() === selectedOutlet.toLowerCase()
  );
  return key ? detail.outlets[key] : 0;
}

const USAGE_NOTES: Partial<Record<ProductCategory, string>> = {
  cleanser: "Pakai pagi & malam sebagai langkah pertama.",
  toner: "Pakai setelah cuci muka, sebelum serum/moisturizer.",
  serum: "Pakai setelah toner, sebelum moisturizer. Mulai 2-3x seminggu kalau baru coba.",
  moisturizer: "Pakai pagi & malam setelah serum/toner.",
  sunscreen: "Pakai pagi sebagai langkah terakhir, ulangi tiap 2-3 jam kalau di luar.",
  mask: "Pakai 1-2x seminggu, jangan tiap hari.",
  exfoliant: "Pakai malam hari 1-2x seminggu, wajib sunscreen paginya.",
};

function buildReason(
  scored: ScoredProduct,
  profile: ConsultProfile,
  detail: ProductDetail
): string {
  const bits: string[] = [];
  const { tags } = scored;

  if (profile.skinType && tags.skinTypes.includes(profile.skinType)) {
    bits.push(`Cocok untuk kulit ${labelFor(profile.skinType).toLowerCase()}`);
  } else if (tags.isSkincare) {
    bits.push("Produk basic yang aman untuk banyak jenis kulit");
  }

  const matched = profile.concerns.filter(
    (c) => c !== "none" && tags.concerns.includes(c)
  );
  if (matched.length > 0) {
    const sev =
      profile.severity === "ringan" ? " ringan" : profile.severity === "sedang" ? "" : "";
    bits.push(`membantu masalah ${labelsFor(matched).toLowerCase()}${sev}`);
  }

  const range = budgetRange(profile.budget);
  const harga = parseHarga(scored.product.harga);
  if (!range || (harga >= range.min && harga <= range.max)) {
    bits.push("harga masuk budget");
  }

  const total = Object.values(detail.outlets).reduce((a, b) => a + b, 0);
  if (total > 0) bits.push("stok tersedia");

  const text = bits.join(", ");
  return text.charAt(0).toUpperCase() + text.slice(1) + ".";
}

/** Pesan WhatsApp order dengan ringkasan konsultasi */
function buildOrderWaUrl(
  product: ProductDetail,
  profile: ConsultProfile
): string {
  const number =
    process.env.WA_ADMIN_NUMBER || process.env.NEXT_PUBLIC_WA_NUMBER || "";
  if (!number) return "";

  const outletName =
    !profile.selectedOutlet || profile.selectedOutlet === "all"
      ? "Semua outlet"
      : profile.selectedOutlet === "nearest"
      ? "Outlet terdekat"
      : profile.selectedOutlet;

  const message = [
    "Halo Beauty Kendari, saya mau pesan produk:",
    `Nama Produk: ${product.nama}`,
    `Harga: Rp ${product.harga}`,
    `Outlet: ${outletName}`,
    "",
    "Hasil konsultasi Moomo AI:",
    `Jenis kulit: ${labelFor(profile.skinType)}`,
    `Masalah: ${labelsFor(profile.concerns)}`,
    `Budget: ${labelFor(profile.budget)}`,
    "",
    "Apakah stoknya masih tersedia?",
  ].join("\n");

  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

function toListItem(
  scored: ScoredProduct,
  detail: ProductDetail,
  profile: ConsultProfile
): ProductListItem {
  const total = Object.values(detail.outlets).reduce((a, b) => a + b, 0);
  const stockAtOutlet = outletStock(detail, profile.selectedOutlet);

  let wa_url: string | undefined;
  let wa_disabled_reason: string | undefined;

  if (total <= 0) {
    wa_disabled_reason = "Stok kosong, cek lagi nanti ya";
  } else if (stockAtOutlet !== null && stockAtOutlet <= 0) {
    wa_disabled_reason = "Stok kosong di outlet ini — cek stok outlet lain";
  } else {
    wa_url = buildOrderWaUrl(detail, profile) || undefined;
    if (!wa_url) wa_disabled_reason = "Nomor WhatsApp admin belum dikonfigurasi";
  }

  return {
    product: detail,
    reason: buildReason(scored, profile, detail),
    usage_note: USAGE_NOTES[scored.tags.category],
    wa_url,
    wa_disabled_reason,
  };
}

export interface RecommendationResult {
  items: ProductListItem[];
  barcodes: string[];
  minPrice: number;
}

export interface RecommendOptions {
  mode?: "initial" | "cheaper" | "more";
  excludeBarcodes?: string[];
  cheaperThan?: number;
}

export async function recommendProducts(
  profile: ConsultProfile,
  options: RecommendOptions = {}
): Promise<RecommendationResult> {
  const { mode = "initial", excludeBarcodes = [], cheaperThan } = options;
  const excluded = new Set(excludeBarcodes);

  // 1. Kumpulkan kandidat dari beberapa kata kunci pencarian
  const seeds = searchSeeds(profile);
  const searchResults = await Promise.all(
    seeds.map((s) => searchProducts(s, 10).catch(() => [] as Product[]))
  );

  const byBarcode = new Map<string, Product>();
  for (const list of searchResults) {
    for (const p of list) {
      if (excluded.has(p.barcode)) continue;
      if (!byBarcode.has(p.barcode)) byBarcode.set(p.barcode, p);
    }
  }

  // 2. Skor + filter
  let scored = [...byBarcode.values()]
    .map((p) => scoreProduct(p, profile))
    .filter((s) => s.score > 0)
    .filter((s) => !containsAvoided(s.tags, profile.avoidedIngredients));

  if (mode === "cheaper" && cheaperThan) {
    scored = scored.filter((s) => parseHarga(s.product.harga) < cheaperThan);
  }

  scored.sort((a, b) => b.score - a.score);

  // 3. Ambil detail stok untuk kandidat teratas (paralel)
  const topCandidates = scored.slice(0, 12);
  const details = await Promise.all(
    topCandidates.map((s) =>
      getProductDetail(s.product)
        .then((d) => ({ scored: s, detail: d }))
        .catch(() => ({ scored: s, detail: null }))
    )
  );

  const withDetail = details.filter(
    (d): d is { scored: ScoredProduct; detail: ProductDetail } => d.detail !== null
  );

  // Bonus stok di outlet pilihan, penalti kalau kosong total
  const adjusted = withDetail
    .map(({ scored: s, detail }) => {
      let score = s.score;
      const total = Object.values(detail.outlets).reduce((a, b) => a + b, 0);
      if (total <= 0) score -= 50;
      const atOutlet = outletStock(detail, profile.selectedOutlet);
      if (atOutlet !== null && atOutlet > 0) score += 15;
      return { scored: { ...s, score }, detail };
    })
    .filter(({ scored: s }) => s.score > 0)
    .sort((a, b) => b.scored.score - a.scored.score);

  // 4. Bentuk hasil sesuai tipe rekomendasi
  const recType = profile.recommendationType || "single";
  const limit = getRecommendationLimit(recType);
  let picked: typeof adjusted = [];

  if (recType === "basic_routine" || recType === "full_package") {
    const wanted: ProductCategory[] =
      recType === "basic_routine"
        ? ["cleanser", "moisturizer", "sunscreen"]
        : ["cleanser", "toner", "serum", "moisturizer", "sunscreen"];
    const usedBarcodes = new Set<string>();
    for (const cat of wanted) {
      if (picked.length >= limit) break;
      const best = adjusted.find(
        (a) =>
          a.scored.tags.category === cat && !usedBarcodes.has(a.detail.barcode)
      );
      if (best) {
        picked.push(best);
        usedBarcodes.add(best.detail.barcode);
      }
    }
  } else {
    picked = adjusted.slice(0, limit);
  }

  const items = picked.map(({ scored: s, detail }) =>
    toListItem(s, detail, profile)
  );
  const prices = picked.map(({ detail }) => parseHarga(detail.harga));

  return {
    items,
    barcodes: picked.map(({ detail }) => detail.barcode),
    minPrice: prices.length > 0 ? Math.min(...prices) : 0,
  };
}
