/**
 * Tagging layer: menebak kategori, kecocokan jenis kulit, concern, dan
 * kandungan produk dari nama + brand (katalog belum punya field khusus).
 * Semua mapping kata kunci dikumpulkan di sini biar gampang dirawat.
 */

export type ProductCategory =
  | "cleanser"
  | "toner"
  | "serum"
  | "moisturizer"
  | "sunscreen"
  | "mask"
  | "exfoliant"
  | "makeup"
  | "bodycare"
  | "haircare"
  | "other";

export interface ProductTags {
  category: ProductCategory;
  isSkincare: boolean;
  skinTypes: string[];
  concerns: string[];
  ingredients: string[];
  /** Mengandung active kuat (retinol, AHA/BHA, vit C tinggi) */
  strongActive: boolean;
}

const CATEGORY_KEYWORDS: Array<[ProductCategory, string[]]> = [
  ["sunscreen", ["sunscreen", "sunblock", "spf", "uv protect", "sun care"]],
  [
    "cleanser",
    ["facial wash", "face wash", "cleanser", "cleaser", "facial foam", "cleansing", "micellar", "pembersih wajah"],
  ],
  ["toner", ["toner", "essence"]],
  ["serum", ["serum", "ampoule", "booster"]],
  [
    "moisturizer",
    ["moisturizer", "moisturiser", "day cream", "night cream", "face cream", "krim wajah", "gel cream", "pelembab", "moisture"],
  ],
  ["mask", ["mask", "masker", "sheet mask", "clay"]],
  ["exfoliant", ["exfoliat", "peeling", "scrub wajah"]],
  [
    "makeup",
    ["lipstick", "lip cream", "lip tint", "lipstik", "cushion", "foundation", "concealer", "powder", "bedak", "blush", "mascara", "eyeliner", "eyeshadow", "brow"],
  ],
  [
    "bodycare",
    ["body lotion", "body wash", "body serum", "body scrub", "hand body", "handbody", "lotion", "body cream", "deodorant", "body mist"],
  ],
  [
    "haircare",
    ["shampoo", "sampo", "conditioner", "hair tonic", "hair mask", "hair oil", "hair serum", "hair vitamin"],
  ],
];

const INGREDIENT_KEYWORDS: Array<[string, string[]]> = [
  ["niacinamide", ["niacinamide", "niacin"]],
  ["vitamin_c", ["vitamin c", "vit c", "ascorbic", "vitc"]],
  ["retinol", ["retinol", "retinal", "retinoid"]],
  ["aha_bha", ["aha", "bha", "pha", "salicylic", "glycolic", "lactic", "exfoliat", "peeling"]],
  ["alkohol_fragrance", ["parfum", "perfume", "fragrance", "eau de"]],
  ["centella", ["centella", "cica"]],
  ["hyaluronic", ["hyaluron", "ha "]],
  ["ceramide", ["ceramide"]],
  ["tea_tree", ["tea tree"]],
  ["sulfur", ["sulfur", "belerang"]],
];

const CONCERN_KEYWORDS: Array<[string, string[]]> = [
  ["jerawat", ["acne", "jerawat", "anti acne", "spot", "blemish", "tea tree", "sulfur", "salicylic"]],
  ["bekas_jerawat", ["scar", "bekas jerawat", "brightening", "niacinamide", "dark spot"]],
  ["kusam", ["bright", "glow", "white", "cerah", "radiant", "luminous", "vitamin c", "vit c"]],
  ["komedo", ["komedo", "blackhead", "pore", "charcoal", "clay", "bha", "salicylic"]],
  ["flek", ["flek", "dark spot", "spot care", "melasma", "white", "bright"]],
  ["pori", ["pore", "pori", "bha", "clay"]],
  ["kulit_kering", ["hydra", "moist", "lembap", "ceramide", "hyaluron", "nutri", "barrier"]],
  ["minyak_berlebih", ["oil control", "oil-free", "matte", "acne", "clay", "sebum"]],
  ["bruntusan", ["bruntusan", "acne", "cica", "centella", "soothing", "calming", "bha"]],
];

const OILY_HINTS = ["acne", "oil control", "matte", "sebum", "clay", "charcoal", "bha", "salicylic"];
const DRY_HINTS = ["hydra", "moist", "lembap", "ceramide", "hyaluron", "nutri", "rich", "barrier"];
const SENSITIVE_HINTS = ["gentle", "sensitive", "sensitif", "soothing", "calming", "cica", "centella", "hypoallergenic", "low ph"];

/** Kategori yang aman untuk safe mode (kondisi cukup parah) */
export const SAFE_CATEGORIES: ProductCategory[] = [
  "cleanser",
  "moisturizer",
  "sunscreen",
];

export function tagProduct(product: {
  nama: string;
  brand?: string;
}): ProductTags {
  const haystack = `${product.nama} ${product.brand ?? ""}`.toLowerCase();

  let category: ProductCategory = "other";
  for (const [cat, keywords] of CATEGORY_KEYWORDS) {
    if (keywords.some((k) => haystack.includes(k))) {
      category = cat;
      break;
    }
  }

  const ingredients = INGREDIENT_KEYWORDS.filter(([, kws]) =>
    kws.some((k) => haystack.includes(k))
  ).map(([name]) => name);

  const concerns = CONCERN_KEYWORDS.filter(([, kws]) =>
    kws.some((k) => haystack.includes(k))
  ).map(([name]) => name);

  const skinTypes: string[] = [];
  if (OILY_HINTS.some((k) => haystack.includes(k))) {
    skinTypes.push("berminyak", "kombinasi");
  }
  if (DRY_HINTS.some((k) => haystack.includes(k))) {
    skinTypes.push("kering", "normal");
  }
  if (SENSITIVE_HINTS.some((k) => haystack.includes(k))) {
    skinTypes.push("sensitif");
  }
  // Kategori dasar cocok untuk semua jenis kulit kalau tidak ada hint spesifik
  if (
    skinTypes.length === 0 &&
    (category === "cleanser" || category === "sunscreen" || category === "moisturizer" || category === "toner")
  ) {
    skinTypes.push("normal", "berminyak", "kering", "kombinasi");
  }

  const isSkincare =
    category !== "makeup" &&
    category !== "bodycare" &&
    category !== "haircare" &&
    category !== "other";

  const strongActive =
    ingredients.includes("retinol") ||
    ingredients.includes("aha_bha") ||
    category === "exfoliant";

  return {
    category,
    isSkincare,
    skinTypes: [...new Set(skinTypes)],
    concerns,
    ingredients,
    strongActive,
  };
}

/** Cek apakah produk mengandung bahan yang dihindari user */
export function containsAvoided(
  tags: ProductTags,
  avoided: string[]
): boolean {
  return avoided.some((a) => tags.ingredients.includes(a));
}
