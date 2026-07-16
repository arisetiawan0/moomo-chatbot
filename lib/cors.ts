import { NextResponse } from "next/server";

const allowedOrigin = process.env.ALLOWED_ORIGIN || "*";

export function corsHeaders(): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };
}

export function jsonResponse(body: object, status = 200): NextResponse {
  return NextResponse.json(body, { status, headers: corsHeaders() });
}

export function preflightResponse(): NextResponse {
  return new NextResponse(null, {
    status: 204,
    headers: corsHeaders(),
  });
}
