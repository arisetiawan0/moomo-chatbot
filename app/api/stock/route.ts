import { getStock } from "@/lib/catalog-api";
import { jsonResponse, preflightResponse } from "@/lib/cors";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const barcode = searchParams.get("barcode") || undefined;
  const nama = searchParams.get("nama") || undefined;

  if (!barcode && !nama) {
    return jsonResponse(
      { ok: false, error: "Either 'barcode' or 'nama' is required" },
      400
    );
  }

  try {
    const data = await getStock(barcode, nama);
    if (!data) {
      return jsonResponse(
        { ok: false, error: "Product not found" },
        404
      );
    }
    return jsonResponse({ ok: true, data });
  } catch (err) {
    console.error("[api/stock] error", err);
    return jsonResponse(
      { ok: false, error: "Failed to fetch stock" },
      502
    );
  }
}

export function OPTIONS() {
  return preflightResponse();
}
