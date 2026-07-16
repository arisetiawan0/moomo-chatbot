import type { RecommendRequestBody } from "@/lib/types";
import { recommendProducts } from "@/lib/recommendation-engine";
import { labelsFor } from "@/lib/consultation-types";
import { jsonResponse, preflightResponse } from "@/lib/cors";

export const dynamic = "force-dynamic";

function buildIntro(
  mode: RecommendRequestBody["mode"],
  count: number,
  concerns: string[],
  recommendationType: string
): string {
  if (count === 0) {
    if (mode === "cheaper")
      return "Hmm, belum ada alternatif yang lebih murah dan tetap cocok nih kak 🤔 Mau coba ubah budget atau lihat produk lain?";
    if (mode === "more")
      return "Produk lain yang cocok sudah habis nih kak 😅 Mau ulangi konsultasi dengan pilihan berbeda?";
    return "Hmm, belum nemu yang pas banget nih kak 🤔 Coba ubah budget atau pilihannya ya!";
  }
  if (mode === "cheaper") {
    return recommendationType === "single"
      ? "Ini alternatif lebih murah yang paling cocok untuk kakak 💰"
      : "Ini alternatif yang lebih ramah di kantong tapi tetap cocok kak 💰";
  }
  if (mode === "more") {
    return recommendationType === "single"
      ? "Ini 1 produk lain yang juga cocok untuk kakak ✨"
      : "Ini produk lain yang juga cocok untuk kakak ✨";
  }
  const concernText =
    concerns.length > 0 && concerns[0] !== "none"
      ? ` untuk masalah ${labelsFor(concerns).toLowerCase()}`
      : "";
  if (recommendationType === "single") {
    return `Ini dia 1 produk utama yang paling cocok${concernText} kak ✨`;
  }
  if (recommendationType === "basic_routine") {
    return "Ini dia basic skincare routine yang cocok untuk kakak ✨";
  }
  if (recommendationType === "full_package") {
    return "Ini dia paket lengkap yang bisa kakak pertimbangkan ✨";
  }
  return `Ini dia produk pilihan Moomo${concernText} kak ✨ Sudah diurutkan dari yang paling cocok:`;
}

export async function POST(request: Request) {
  let body: RecommendRequestBody;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: "Invalid JSON body" }, 400);
  }

  if (!body?.profile || typeof body.profile !== "object") {
    return jsonResponse({ ok: false, error: "Field 'profile' is required" }, 400);
  }

  const profile = {
    consultationType: body.profile.consultationType ?? "skincare",
    skinType: String(body.profile.skinType ?? ""),
    concerns: Array.isArray(body.profile.concerns) ? body.profile.concerns : [],
    severity: String(body.profile.severity ?? ""),
    currentProducts: Array.isArray(body.profile.currentProducts)
      ? body.profile.currentProducts
      : [],
    avoidedIngredients: Array.isArray(body.profile.avoidedIngredients)
      ? body.profile.avoidedIngredients
      : [],
    budget: String(body.profile.budget ?? ""),
    recommendationType: String(body.profile.recommendationType ?? "single"),
    selectedOutlet: String(body.profile.selectedOutlet ?? "all"),
    safeMode: Boolean(body.profile.safeMode),
  };

  try {
    const mode = body.mode ?? "initial";
    const result = await recommendProducts(profile, {
      mode,
      excludeBarcodes: Array.isArray(body.excludeBarcodes)
        ? body.excludeBarcodes.slice(0, 100)
        : [],
      cheaperThan:
        typeof body.cheaperThan === "number" && body.cheaperThan > 0
          ? body.cheaperThan
          : undefined,
    });

    const intro = buildIntro(
      mode,
      result.items.length,
      profile.concerns,
      profile.recommendationType
    );

    if (result.items.length === 0) {
      return jsonResponse({
        ok: true,
        reply: { type: "text", text: intro },
        meta: { barcodes: [], minPrice: 0 },
      });
    }

    return jsonResponse({
      ok: true,
      reply: { type: "product_list", products: result.items, intro },
      meta: { barcodes: result.barcodes, minPrice: result.minPrice },
    });
  } catch (err) {
    console.error("[api/recommend] error", err);
    return jsonResponse({ ok: false, error: "Recommendation failed" }, 500);
  }
}

export function OPTIONS() {
  return preflightResponse();
}
