import { NextRequest, NextResponse } from "next/server";
import { rateLimited, payloadTooLarge } from "@/lib/rate-limit";
import { timingSafeEqual } from "crypto";

/**
 * Image generation endpoint for the n8n blog workflow.
 * n8n (Hugging Face Space) cannot reach api.cloudflare.com directly,
 * so it calls this route and Vercel calls Cloudflare Workers AI.
 * Auth reuses the existing N8N_API_SECRET / x-n8n-api-key pair.
 * Requires env: CLOUDFLARE_API_TOKEN (CLOUDFLARE_ACCOUNT_ID optional).
 */

const ALLOWED_MODELS = new Set([
  "@cf/black-forest-labs/flux-2-klein-9b",
  "@cf/black-forest-labs/flux-2-klein-4b",
]);

function safeCompare(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  return timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

export async function POST(request: NextRequest) {
  if (payloadTooLarge(request, 65536)) return NextResponse.json({ error: "Payload too large" }, { status: 413 });
  if (rateLimited(request, "genimg", 30)) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  const apiKey = request.headers.get("x-n8n-api-key") || "";
  const expectedKey = process.env.N8N_API_SECRET || "";
  if (!expectedKey || !apiKey || !safeCompare(apiKey, expectedKey)) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const accountId =
    process.env.CLOUDFLARE_ACCOUNT_ID || "b333b68f4980044071b3a12ddf21b78d";
  const apiToken = process.env.CLOUDFLARE_API_TOKEN;
  if (!apiToken) {
    return NextResponse.json(
      { success: false, error: "CLOUDFLARE_API_TOKEN is not configured" },
      { status: 500 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, error: "Invalid JSON" }, { status: 400 });
  }

  const prompt = String(body.prompt || "").slice(0, 2000);
  if (!prompt) {
    return NextResponse.json(
      { success: false, error: "prompt is required" },
      { status: 400 }
    );
  }
  const model = ALLOWED_MODELS.has(String(body.model))
    ? String(body.model)
    : "@cf/black-forest-labs/flux-2-klein-4b";
  const clamp = (value: unknown, fallback: number) =>
    Math.min(Math.max(parseInt(String(value), 10) || fallback, 256), 2048);
  const width = clamp(body.width, 1216);
  const height = clamp(body.height, 640);

  const form = new FormData();
  form.append("prompt", prompt);
  form.append("width", String(width));
  form.append("height", String(height));

  const cfRes = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${model}`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${apiToken}` },
      body: form,
    }
  );

  const data = (await cfRes.json().catch(() => null)) as
    | { result?: { image?: string } }
    | null;
  if (!cfRes.ok || !data?.result?.image) {
    return NextResponse.json(
      {
        success: false,
        error: "Cloudflare image generation failed",
        status: cfRes.status,
      },
      { status: 502 }
    );
  }

  // Same shape n8n already expects: $json.result.image (base64) for ImgBB.
  return NextResponse.json({ success: true, result: { image: data.result.image } });
}
