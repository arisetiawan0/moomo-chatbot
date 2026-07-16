import { processChat, processChatStream } from "@/lib/chat-engine";
import type { ChatRequestBody } from "@/lib/types";
import { jsonResponse, preflightResponse } from "@/lib/cors";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: ChatRequestBody;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: "Invalid JSON body" }, 400);
  }

  if (!body || !Array.isArray(body.messages) || body.messages.length === 0) {
    return jsonResponse(
      { ok: false, error: "Field 'messages' is required" },
      400
    );
  }

  // Check if client wants streaming (Accept: text/event-stream or query param)
  const url = new URL(request.url);
  const wantsStream =
    request.headers.get("accept")?.includes("text/event-stream") ||
    url.searchParams.get("stream") === "1";

  if (wantsStream) {
    try {
      const stream = processChatStream(body);
      return new Response(stream, {
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
          Connection: "keep-alive",
          "Access-Control-Allow-Origin": "*",
        },
      });
    } catch (err) {
      console.error("[api/chat] stream error", err);
      return jsonResponse(
        { ok: false, error: "Chat streaming failed" },
        500
      );
    }
  }

  // Non-streaming fallback
  try {
    const { reply } = await processChat(body);
    return jsonResponse({ ok: true, reply });
  } catch (err) {
    console.error("[api/chat] error", err);
    return jsonResponse(
      { ok: false, error: "Chat processing failed" },
      500
    );
  }
}

export function OPTIONS() {
  return preflightResponse();
}
