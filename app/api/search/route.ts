import { searchProducts } from "@/lib/catalog-api";
import { jsonResponse, preflightResponse } from "@/lib/cors";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q");
  const limitParam = searchParams.get("limit");
  const limit = limitParam ? parseInt(limitParam, 10) : 10;

  if (!q || !q.trim()) {
    return jsonResponse(
      { ok: false, error: "Query parameter 'q' is required" },
      400
    );
  }

  if (Number.isNaN(limit) || limit < 1 || limit > 10) {
    return jsonResponse(
      { ok: false, error: "Limit must be between 1 and 10" },
      400
    );
  }

  try {
    const data = await searchProducts(q, limit);
    return jsonResponse({ ok: true, data });
  } catch (err) {
    console.error("[api/search] error", err);
    return jsonResponse(
      { ok: false, error: "Failed to search products" },
      502
    );
  }
}

export function OPTIONS() {
  return preflightResponse();
}
