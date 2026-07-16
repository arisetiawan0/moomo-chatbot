import "server-only";
import type {
  ChatRequestBody,
  ChatResponse,
  MessageContent,
  Product,
  ProductDetail,
  ProductListItem,
  QuickReplyOption,
} from "./types";
import { searchProducts, getProductDetail, findSimilarProducts } from "./catalog-api";
import { buildConsultMenuContent } from "./consultation-flow";
import { buildWhatsAppLink } from "./wa-link-server";
import { getAIProvider, isAIEnabled } from "./ai-provider";
import { SYSTEM_PROMPT, buildUserPrompt } from "./prompts";
import { tagProduct } from "./product-tags";

/**
 * Detect if user is asking about products/stock.
 */
function isProductQuery(
  text: string,
  messages: ChatRequestBody["messages"]
): boolean {
  const transactional =
    /\b(stok|stock|stoknya|stocknya|harga|harganya|ready|tersedia|cari|carikan|beli|jual|ada)\b/i;
  if (transactional.test(text)) return true;

  const generalKnowledge =
    /\b(manfaat|fungsi|kegunaan|kandungan|ingredients?|cara pakai|untuk apa)\b/i;
  if (generalKnowledge.test(text)) return false;

  const previousAi = messages
    .slice(0, -1)
    .reverse()
    .find((message) => message.role === "ai");
  if (/nama produk atau brand yang mau dicari/i.test(previousAi?.text ?? "")) {
    return true;
  }

  return /\b(lipstick|serum|moisturizer|sunscreen|cream|lotion|toner|cleanser)\b/i.test(
    text
  );
}

/**
 * Detect if user is starting consultation.
 */
function isConsultRequest(text: string): boolean {
  const keywords = [
    "rekomendasi", "konsultasi", "consult", "saran skincare",
    "cocok", "kulitku", "rekomen",
  ];
  return keywords.some((k) => text.includes(k));
}

/**
 * Extract search keyword from user text.
 */
function extractKeyword(text: string): string {
  const fillers = new Set([
    "cek", "tolong", "dong", "ya", "kak", "mbak",
    "cari", "carikan", "beli", "belikan", "yang", "ada",
    "ga", "gak", "nggak", "stok", "stock", "harga",
    "ready", "tersedia", "apakah", "apa", "itu", "ini",
    "mau", "pingin", "pengen", "tahu", "moomo", "bella",
    "produk", "barangnya", "produknya", "stoknya", "stocknya",
    "harganya", "kegunaan", "gunanya", "fungsi", "manfaat",
    "berapa", "masih", "lagi", "boleh", "nya", "sih",
  ]);
  const tokens = text
    .toLowerCase()
    .replace(/[^\w\s-]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1 && !fillers.has(t));
  return tokens.join(" ");
}

function isAvailabilityQuery(text: string): boolean {
  return /\b(stok|stock|stoknya|stocknya|harga|harganya|ready|tersedia)\b/i.test(
    text
  );
}

function resolveProductKeyword(
  userText: string,
  messages: ChatRequestBody["messages"]
): string {
  const direct = extractKeyword(userText);
  if (direct) return direct;

  const previousUsers = messages
    .slice(0, -1)
    .filter((message) => message.role === "user")
    .reverse();

  for (const message of previousUsers) {
    const candidate = extractKeyword(message.text);
    if (candidate) return candidate;
  }

  return "";
}

const DETAIL_INTENT_PATTERNS = [
  /cek\s+kegunaan/i,
  /kegunaan\s+produk/i,
  /fungsi\s+produk/i,
  /manfaat\s+produk/i,
  /cara\s+pakai/i,
  /cara\s+penggunaan/i,
  /cocok\s+untuk\s+apa/i,
  /untuk\s+kulit\s+apa/i,
  /aman\s+untuk\s+apa/i,
  /harga\s+produk/i,
  /stok\s+produk/i,
  /stock\s+produk/i,
  /ada\s+stok/i,
  /ada\s+stock/i,
  /cek\s+produk/i,
  /untuk\s+apa/i,
  /\bstok\b/i,
  /\bstock\b/i,
  /\bharga\b/i,
  /\bmanfaat\b/i,
  /\bfungsi\b/i,
  /\bkegunaan\b/i,
];

const DETAIL_ACTIONS: QuickReplyOption[] = [
  { id: "pd_stock", label: "Lihat stok per outlet" },
  { id: "pd_usage", label: "Cara pakai" },
  { id: "pd_skin", label: "Cocok untuk kulit apa?" },
  { id: "pd_alternatives", label: "Cari alternatif serupa" },
  { id: "pd_admin", label: "Konsultasi dengan admin" },
];

const GENERIC_PRODUCT_TOKENS = new Set([
  "produk",
  "skincare",
  "skin",
  "care",
  "moisturizer",
  "moisturiser",
  "toner",
  "serum",
  "facial",
  "wash",
  "face",
  "cleanser",
  "sunscreen",
  "sunblock",
  "cream",
  "gel",
  "lotion",
  "mask",
  "masker",
  "spf",
]);

const PRODUCT_STOP_TOKENS = new Set(["the"]);

const PRODUCT_QUERY_FILLERS = [
  "cek kegunaan produk ini",
  "kegunaan produk ini apa",
  "fungsi produk ini apa",
  "manfaat produk ini apa",
  "cara pakai produk ini",
  "cara penggunaan produk ini",
  "produk ini aman untuk apa",
  "ini untuk kulit apa",
  "cocok untuk apa",
  "untuk apa",
  "ada stok",
  "ada stock",
  "cek produk ini",
  "produk ini",
  "kegunaan",
  "fungsi",
  "manfaat",
  "cara pakai",
  "cara penggunaan",
  "stok",
  "stock",
  "harga",
  "cek",
  "tolong",
  "dong",
  "kak",
  "sis",
  "apa",
  "ya",
];

function normalizeProductText(text: string): string {
  return text
    .toLowerCase()
    .replace(/(\d+)\s*(ml|mili|g|gr|gram)\b/g, "$1$2")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokensOf(text: string): string[] {
  return normalizeProductText(text).split(/\s+/).filter(Boolean);
}

function extractProductName(text: string): string {
  let cleaned = ` ${text.replace(/\s+/g, " ")} `;
  for (const phrase of PRODUCT_QUERY_FILLERS) {
    const pattern = new RegExp(`\\b${phrase.replace(/\s+/g, "\\s+")}\\b`, "gi");
    cleaned = cleaned.replace(pattern, " ");
  }
  return cleaned
    .replace(/[?!.,:;]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function hasProductDetailIntent(text: string, productName: string): boolean {
  const hasDetailPhrase = DETAIL_INTENT_PATTERNS.some((pattern) => pattern.test(text));
  if (!hasDetailPhrase) return false;

  const importantTokens = tokensOf(productName).filter(
    (token) => token.length >= 2 && !GENERIC_PRODUCT_TOKENS.has(token)
  );
  return importantTokens.length >= 2 || /\b\d+(ml|g|gr|gram)\b/i.test(productName);
}

function buildSearchQueries(productName: string): string[] {
  const normalized = normalizeProductText(productName);
  const tokens = tokensOf(productName);
  const important = tokens.filter(
    (token) =>
      token.length >= 3 &&
      !GENERIC_PRODUCT_TOKENS.has(token) &&
      !PRODUCT_STOP_TOKENS.has(token)
  );
  const descriptors = tokens.filter((token) => GENERIC_PRODUCT_TOKENS.has(token));
  const withoutSize = normalized.replace(/\b\d+(ml|g|gr|gram)\b/g, "").trim();
  const queries = [
    productName,
    normalized,
    withoutSize,
    important.slice(0, 4).join(" "),
    important.slice(0, 3).join(" "),
    important.slice(0, 2).join(" "),
    important[0] ?? "",
    ...descriptors,
  ];
  return [...new Set(queries.map((q) => q.trim()).filter((q) => q.length >= 3))];
}

function sizeTokens(text: string): string[] {
  return tokensOf(text).filter((token) => /^\d+(ml|g|gr|gram)$/.test(token));
}

function scoreProductMatch(product: Product, query: string): number {
  const queryNorm = normalizeProductText(query);
  const nameNorm = normalizeProductText(product.nama);
  const tags = tagProduct(product);
  const haystackTokens = tokensOf(
    `${product.nama} ${product.brand ?? ""} ${tags.category}`
  );
  const queryTokens = tokensOf(query).filter(
    (token) => !PRODUCT_STOP_TOKENS.has(token)
  );
  const identityTokens = queryTokens.filter(
    (token) => !GENERIC_PRODUCT_TOKENS.has(token)
  );
  const descriptorTokens = queryTokens.filter((token) =>
    GENERIC_PRODUCT_TOKENS.has(token)
  );
  const querySizes = sizeTokens(query);
  if (
    querySizes.length > 0 &&
    !querySizes.some((token) => haystackTokens.includes(token))
  ) {
    return 0;
  }

  if (nameNorm === queryNorm) return 100;

  const coverage = (tokens: string[]) => {
    if (tokens.length === 0) return 1;
    const matched = tokens.filter((token) =>
      haystackTokens.some((candidate) => tokenSimilarity(token, candidate) >= 0.72)
    ).length;
    return matched / tokens.length;
  };

  const identityCoverage = coverage(identityTokens);
  const descriptorCoverage = coverage(descriptorTokens);
  if (identityCoverage < 0.72 || descriptorCoverage < 0.72) return 0;

  const brandTokens = tokensOf(product.brand ?? "").filter(
    (token) => token.length >= 3 && !PRODUCT_STOP_TOKENS.has(token)
  );
  const brandMatched =
    brandTokens.length > 0 &&
    brandTokens.every((brandToken) =>
      queryTokens.some((token) => tokenSimilarity(token, brandToken) >= 0.8)
    );

  if (identityTokens.length === 0) {
    return Math.round(descriptorCoverage * 90);
  }

  const descriptorScore =
    descriptorTokens.length > 0 ? descriptorCoverage * 20 : 20;
  const sizeBonus = querySizes.length > 0 ? 5 : 0;

  return Math.min(
    100,
    Math.round(identityCoverage * 60 + descriptorScore + (brandMatched ? 20 : 0) + sizeBonus)
  );
}

function tokenSimilarity(left: string, right: string): number {
  if (left === right) return 1;
  if (Math.min(left.length, right.length) < 4) return 0;

  const rows = left.length + 1;
  const cols = right.length + 1;
  const matrix = Array.from({ length: rows }, () => Array<number>(cols).fill(0));
  for (let i = 0; i < rows; i += 1) matrix[i][0] = i;
  for (let j = 0; j < cols; j += 1) matrix[0][j] = j;

  for (let i = 1; i < rows; i += 1) {
    for (let j = 1; j < cols; j += 1) {
      const substitution = matrix[i - 1][j - 1] + (left[i - 1] === right[j - 1] ? 0 : 1);
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        substitution
      );
    }
  }

  const distance = matrix[left.length][right.length];
  const maxLength = Math.max(left.length, right.length);
  const maxDistance = maxLength >= 8 ? 2 : 1;
  return distance <= maxDistance ? 1 - distance / maxLength : 0;
}

type ProductMatchConfidence = "high" | "medium" | "none";

interface RankedProductMatch {
  product: Product;
  score: number;
  confidence: ProductMatchConfidence;
}

async function findProductMatches(productName: string): Promise<RankedProductMatch[]> {
  const candidates = new Map<string, Product>();
  const queries = buildSearchQueries(productName);
  const resultSets = await Promise.all(
    queries.map(async (query) => {
      try {
        return await searchProducts(query, 10);
      } catch (err) {
        console.error("[chat-engine] product search error for", query, err);
        return [] as Product[];
      }
    })
  );

  for (const results of resultSets) {
    for (const product of results) {
      if (!candidates.has(product.barcode)) candidates.set(product.barcode, product);
    }
  }

  return [...candidates.values()]
    .map((product) => {
      const score = scoreProductMatch(product, productName);
      const confidence: ProductMatchConfidence =
        score >= 85 ? "high" : score >= 65 ? "medium" : "none";
      return { product, score, confidence };
    })
    .filter((match) => match.confidence !== "none")
    .sort((a, b) => b.score - a.score);
}

async function findBestProductMatch(
  productName: string
): Promise<{ product: Product | null; score: number; confidence: ProductMatchConfidence }> {
  const ranked = await findProductMatches(productName);

  return {
    product: ranked[0]?.product ?? null,
    score: ranked[0]?.score ?? 0,
    confidence: ranked[0]?.confidence ?? "none",
  };
}

function totalStock(product: ProductDetail): number {
  return Object.values(product.outlets).reduce((a, b) => a + b, 0);
}

function buildProductDetailWaUrl(product: ProductDetail, question: string): string {
  const number = process.env.WA_ADMIN_NUMBER || process.env.NEXT_PUBLIC_WA_NUMBER || "";
  if (!number) return "";

  const message = [
    "Halo Beauty Kendari, saya mau tanya produk:",
    `Nama Produk: ${product.nama}`,
    `Harga: Rp ${product.harga}`,
    `Stok: ${totalStock(product)} pcs`,
    "",
    "Pertanyaan:",
    question,
  ].join("\n");

  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

function toProductListItem(
  product: ProductDetail,
  waUrl?: string
): ProductListItem {
  const stock = totalStock(product);
  const defaultWaUrl = waUrl ?? (buildWhatsAppLink(product) || undefined);
  return {
    product,
    reason: `Stok saat dicek ${stock} pcs, dapat berubah`,
    wa_url: stock > 0 ? defaultWaUrl : undefined,
    wa_disabled_reason:
      stock <= 0
        ? "Stok kosong, cek lagi nanti ya"
        : defaultWaUrl
        ? undefined
        : "Nomor WhatsApp admin belum dikonfigurasi",
  };
}

function formatListValue(value?: string | string[]): string | null {
  if (Array.isArray(value)) return value.filter(Boolean).join(", ") || null;
  return value?.trim() || null;
}

function buildDetailTexts(product: ProductDetail): {
  detailText: string;
  usageText: string;
  skinText: string;
} {
  const tags = tagProduct(product);
  const name = product.nama.toLowerCase();
  const benefits = formatListValue(product.benefits);
  const usage = formatListValue(product.usage);
  const skinType = formatListValue(product.skin_type);
  const concerns = formatListValue(product.concern_tags);

  let benefitLines: string[];
  let usageLine = "Gunakan sesuai arahan pada kemasan. Jika kulit terasa tidak nyaman, hentikan dulu dan konsultasikan ke admin.";

  if (benefits) {
    benefitLines = benefits.split(/[,;\n]+/).map((line) => line.trim()).filter(Boolean);
  } else if (tags.category === "moisturizer" || name.includes("moist")) {
    benefitLines = [
      "Membantu melembapkan kulit",
      "Membantu menjaga skin barrier",
      name.includes("cica") || name.includes("centella") || name.includes("b5")
        ? "Membantu menenangkan kulit yang terasa kurang nyaman"
        : "Cocok untuk kulit yang terasa kering atau butuh hidrasi",
      "Bisa digunakan sebagai moisturizer harian",
    ];
    usageLine = "Gunakan setelah cuci muka dan serum, pagi dan malam. Untuk pagi hari, lanjutkan dengan sunscreen.";
  } else if (tags.category === "sunscreen") {
    benefitLines = [
      "Membantu melindungi kulit dari paparan sinar matahari",
      "Membantu menjaga kulit agar tidak mudah terlihat kusam akibat aktivitas luar ruang",
    ];
    usageLine = "Gunakan sebagai langkah terakhir skincare pagi. Ulangi pemakaian saat diperlukan, terutama jika banyak aktivitas luar ruangan.";
  } else if (tags.category === "cleanser") {
    benefitLines = [
      "Membantu membersihkan kotoran, minyak, dan sisa produk di wajah",
      "Menyiapkan kulit sebelum lanjut ke skincare berikutnya",
    ];
    usageLine = "Gunakan sebagai langkah pertama skincare, pagi dan malam. Bilas sampai bersih, lalu lanjut toner/serum/moisturizer.";
  } else if (tags.category === "toner") {
    benefitLines = [
      "Membantu menyegarkan kulit setelah cuci muka",
      "Membantu mempersiapkan kulit sebelum serum atau moisturizer",
    ];
    usageLine = "Gunakan setelah cleansing, lalu lanjutkan dengan serum atau moisturizer.";
  } else if (tags.category === "serum") {
    benefitLines = [
      "Membantu memberi perawatan tambahan sesuai kandungan dan nama produknya",
      "Bisa digunakan sebelum moisturizer dalam rutinitas skincare",
    ];
    usageLine = "Gunakan setelah toner dan sebelum moisturizer. Mulai perlahan jika baru pertama kali mencoba.";
  } else {
    benefitLines = [
      "Membantu melengkapi rutinitas perawatan sesuai kebutuhan kulit",
      "Gunakan sesuai petunjuk pada kemasan produk",
    ];
    usageLine = "Gunakan sesuai arahan pada kemasan. Jika kulit terasa tidak nyaman, hentikan dulu dan konsultasikan ke admin.";
  }

  if (usage) usageLine = usage;

  const detailText = [
    "Kegunaan produk ini:",
    ...benefitLines.map((line) => `- ${line}`),
    "",
    "Cara pakai:",
    usageLine,
  ].join("\n");

  const skinHints = skinType
    ? skinType
    : tags.skinTypes.length > 0
    ? tags.skinTypes.join(", ")
    : "berbagai jenis kulit, tergantung kecocokan masing-masing";
  const concernHints = concerns || (tags.concerns.length > 0 ? tags.concerns.join(", ") : null);
  const skinText = [
    "Cocok untuk kulit apa?",
    `Produk ini bisa dipertimbangkan untuk ${skinHints}.`,
    concernHints ? `Dari nama/kategorinya, produk ini relevan untuk concern: ${concernHints}.` : null,
    "Tetap patch test dulu ya kak kalau kulit kakak sensitif atau mudah reaktif.",
  ]
    .filter(Boolean)
    .join("\n");

  return { detailText, usageText: `Cara pakai:\n${usageLine}`, skinText };
}

/**
 * Fetch products and build context for LLM.
 */
async function fetchProductContext(
  keyword: string
): Promise<{
  products: Product[];
  details: ProductDetail[];
  confidence: ProductMatchConfidence;
}> {
  const matches = await findProductMatches(keyword);
  const highConfidence = matches.filter((match) => match.confidence === "high");
  const selected =
    highConfidence.length > 0 ? highConfidence.slice(0, 10) : matches.slice(0, 1);
  const products = selected.map((match) => match.product);
  const confidence = selected[0]?.confidence ?? "none";

  // Fetch stock details in parallel
  const settled = await Promise.all(
    products.slice(0, 10).map((p) => getProductDetail(p).catch(() => null))
  );
  const details = settled.filter((d): d is ProductDetail => d !== null);

  return { products, details, confidence };
}

function productListReply(details: ProductDetail[], intro: string): MessageContent {
  return {
    type: "product_list",
    products: details.map((d) => toProductListItem(d)),
    intro,
  };
}

async function productDetailReply(
  detail: ProductDetail,
  originalQuestion: string,
  mediumConfidence = false
): Promise<MessageContent> {
  const detailWaUrl = buildProductDetailWaUrl(detail, originalQuestion) || undefined;
  const similarSeeds = await findSimilarProducts(detail, 4);
  const similarDetails = await Promise.all(
    similarSeeds.map((product) => getProductDetail(product).catch(() => null))
  );
  const similarProducts = similarDetails
    .filter((product): product is ProductDetail => product !== null)
    .map((product) => toProductListItem(product));
  const { detailText, usageText, skinText } = buildDetailTexts(detail);
  const outletLines = Object.entries(detail.outlets)
    .map(([outlet, stock]) => `- ${outlet}: ${stock} pcs`)
    .join("\n");
  const stockText = [
    `Total stok ${detail.nama}: ${totalStock(detail)} pcs`,
    outletLines ? "" : null,
    outletLines || null,
    "Stok dapat berubah sewaktu-waktu. Konfirmasi lagi sebelum datang atau memesan ya, kak.",
  ]
    .filter(Boolean)
    .join("\n");

  return {
    type: "product_detail",
    intro: mediumConfidence
      ? `Aku menemukan produk yang mirip: ${detail.nama}. Apakah ini yang kakak maksud?`
      : "Ini produk yang kakak cari ✨",
    item: toProductListItem(detail, detailWaUrl),
    detailText,
    usageText,
    skinText,
    stockText,
    similarProducts,
    adminUrl: detailWaUrl,
    actions: DETAIL_ACTIONS,
  };
}

async function maybeHandleProductDetailIntent(
  userText: string,
  messages: ChatRequestBody["messages"]
): Promise<MessageContent | null> {
  const productName = isAvailabilityQuery(userText)
    ? resolveProductKeyword(userText, messages)
    : extractProductName(userText);
  if (!hasProductDetailIntent(userText, productName)) return null;

  const match = await findBestProductMatch(productName);
  if (!match.product || match.confidence === "none") {
    return {
      type: "text",
      text: "Aku belum menemukan produk yang cukup cocok di katalog, kak. Bisa cek lagi nama/brand-nya atau minta bantuan admin Beauty Kendari.",
    };
  }

  const detail = await getProductDetail(match.product).catch((err) => {
    console.error("[chat-engine] product stock lookup error", err);
    return null;
  });
  if (!detail) {
    return {
      type: "text",
      text: "Aku belum menemukan detail stok produk itu di katalog, kak. Mau aku carikan yang mirip?",
    };
  }

  return productDetailReply(detail, userText, match.confidence === "medium");
}

/**
 * Main chat processor — LLM-first with API data injection.
 * Consultation flow is now driven client-side; here we only bootstrap it.
 */
export async function processChat(
  body: ChatRequestBody
): Promise<ChatResponse> {
  const lastUser = [...body.messages].reverse().find((m) => m.role === "user");
  const userText = lastUser?.text ?? "";
  const normalized = userText
    .toLowerCase()
    .trim()
    .replace(/[?!.,]+$/g, "");

  if (!normalized) {
    return {
      reply: {
        type: "text",
        text: "Halo kak! Ada yang bisa Moomo bantu? ✨",
      },
    };
  }

  const chatHistory = body.messages.map((m) => ({
    role: m.role as "user" | "ai",
    text: m.text,
  }));

  const detailReply = await maybeHandleProductDetailIntent(userText, body.messages);
  if (detailReply) return { reply: detailReply };

  // === Product / stock query ===
  let productContext:
    | {
        products: Product[];
        details: ProductDetail[];
        confidence: ProductMatchConfidence;
      }
    | undefined;

  if (isProductQuery(normalized, body.messages)) {
    const keyword = resolveProductKeyword(userText, body.messages);
    if (keyword.length >= 2) {
      try {
        productContext = await fetchProductContext(keyword);
      } catch {
        // continue without product data
      }
    }

    if (productContext?.confidence === "medium" && productContext.details[0]) {
      return {
        reply: await productDetailReply(productContext.details[0], userText, true),
      };
    }

    if (!productContext?.details.length) {
      return {
        reply: {
          type: "text",
          text: keyword
            ? "Aku belum menemukan produk yang cukup cocok di katalog, kak. Bisa cek lagi nama/brand-nya atau minta bantuan admin Beauty Kendari."
            : "Sebutkan nama atau brand produknya ya, kak, supaya stok dan harganya bisa aku cek di katalog.",
        },
      };
    }
  }

  // === Start consultation menu if requested (and not a product lookup) ===
  if (isConsultRequest(normalized) && !productContext?.details.length) {
    return { reply: buildConsultMenuContent() };
  }

  // === Normal chat — LLM handles everything ===
  if (isAIEnabled()) {
    try {
      const ai = getAIProvider();
      const prompt = buildUserPrompt(userText, chatHistory, {
        products: productContext?.details,
      });

      const text = await ai.generateText({
        systemPrompt: SYSTEM_PROMPT,
        userPrompt: prompt,
        maxTokens: productContext?.details.length ? 150 : 400,
        temperature: 0.8,
      });

      const cleaned = text
        .replace(/^\s*(moomo|bella|asisten):\s*/i, "")
        .replace(/["'`]+/g, "")
        .trim();

      if (cleaned) {
        if (productContext && productContext.details.length > 0) {
          const intro = cleaned.length > 200 ? cleaned.slice(0, 197) + "..." : cleaned;
          return { reply: productListReply(productContext.details, intro) };
        }
        return { reply: { type: "text", text: cleaned } };
      }
    } catch (err) {
      console.error("[chat-engine] LLM error", err);
    }
  }

  // Fallback: product data without LLM, or generic response
  if (productContext && productContext.details.length > 0) {
    return {
      reply: productListReply(
        productContext.details,
        "Ini produk yang Moomo temukan:"
      ),
    };
  }

  return {
    reply: {
      type: "text",
      text: "Hmm, Moomo belum ngerti maksudnya nih kak 😅 Bisa dijelasin lagi atau pilih opsi di atas ya!",
    },
  };
}

/**
 * Async generator that yields NDJSON lines for streaming.
 */
async function* chatStreamGenerator(
  body: ChatRequestBody
): AsyncGenerator<string> {
  const lastUser = [...body.messages].reverse().find((m) => m.role === "user");
  const userText = lastUser?.text ?? "";
  const normalized = userText.toLowerCase().trim().replace(/[?!.,]+$/g, "");

  function line(obj: Record<string, unknown>): string {
    return JSON.stringify(obj) + "\n";
  }

  if (!normalized) {
    yield line({ type: "done", reply: { type: "text", text: "Halo kak! Ada yang bisa Moomo bantu? ✨" } });
    return;
  }

  const chatHistory = body.messages.map((m) => ({
    role: m.role as "user" | "ai",
    text: m.text,
  }));

  const detailReply = await maybeHandleProductDetailIntent(userText, body.messages);
  if (detailReply) {
    yield line({ type: "done", reply: detailReply });
    return;
  }

  let productContext:
    | {
        products: Product[];
        details: ProductDetail[];
        confidence: ProductMatchConfidence;
      }
    | undefined;

  if (isProductQuery(normalized, body.messages)) {
    const keyword = resolveProductKeyword(userText, body.messages);
    if (keyword.length >= 2) {
      try {
        productContext = await fetchProductContext(keyword);
      } catch {
        // continue
      }
    }

    if (productContext?.confidence === "medium" && productContext.details[0]) {
      yield line({
        type: "done",
        reply: await productDetailReply(productContext.details[0], userText, true),
      });
      return;
    }

    if (!productContext?.details.length) {
      yield line({
        type: "done",
        reply: {
          type: "text",
          text: keyword
            ? "Aku belum menemukan produk yang cukup cocok di katalog, kak. Bisa cek lagi nama/brand-nya atau minta bantuan admin Beauty Kendari."
            : "Sebutkan nama atau brand produknya ya, kak, supaya stok dan harganya bisa aku cek di katalog.",
        },
      });
      return;
    }
  }

  if (isConsultRequest(normalized) && !productContext?.details.length) {
    yield line({ type: "done", reply: buildConsultMenuContent() });
    return;
  }

  // Stream LLM response
  if (isAIEnabled()) {
    try {
      const ai = getAIProvider();
      const prompt = buildUserPrompt(userText, chatHistory, {
        products: productContext?.details,
      });

      const maxTokens = productContext?.details.length ? 150 : 400;
      const aiStream = await ai.streamText({
        systemPrompt: SYSTEM_PROMPT,
        userPrompt: prompt,
        maxTokens,
        temperature: 0.8,
      });

      const reader = aiStream.getReader();
      let fullText = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        fullText += value;
        yield line({ type: "chunk", text: value });
      }

      const cleaned = fullText
        .replace(/^\s*(moomo|bella|asisten):\s*/i, "")
        .replace(/["'`]+/g, "")
        .trim();

      const finalText = cleaned.length > 200 && productContext?.details.length
        ? cleaned.slice(0, 197) + "..."
        : cleaned || "Hmm, Moomo belum ngerti maksudnya nih kak 😅 Bisa dijelasin lagi?";

      if (productContext && productContext.details.length > 0) {
        yield line({ type: "done", reply: productListReply(productContext.details, finalText) });
      } else {
        yield line({ type: "done", reply: { type: "text", text: finalText } });
      }
      return;
    } catch (err) {
      console.error("[chat-engine] LLM stream error", err);
    }
  }

  // Fallback: no streaming
  if (productContext && productContext.details.length > 0) {
    yield line({
      type: "done",
      reply: productListReply(productContext.details, "Ini produk yang Moomo temukan:"),
    });
    return;
  }

  yield line({
    type: "done",
    reply: { type: "text", text: "Hmm, Moomo belum ngerti maksudnya nih kak 😅 Bisa dijelasin lagi atau pilih opsi di atas ya!" },
  });
}

/**
 * Streaming chat processor.
 * Returns a ReadableStream that yields NDJSON lines.
 */
export function processChatStream(
  body: ChatRequestBody
): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  const generator = chatStreamGenerator(body);

  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const { done, value } = await generator.next();
        if (done) {
          controller.close();
        } else {
          controller.enqueue(encoder.encode(value));
        }
      } catch (err) {
        console.error("[chat-engine] stream pull error", err);
        controller.enqueue(
          encoder.encode(
            JSON.stringify({
              type: "done",
              reply: { type: "text", text: "Yah, ada gangguan nih kak 😅 Coba lagi ya!" },
            }) + "\n"
          )
        );
        controller.close();
      }
    },
  });
}
