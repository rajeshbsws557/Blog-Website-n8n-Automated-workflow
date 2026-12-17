import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createHash, timingSafeEqual } from "crypto";

// Muse daily writer publish endpoint (added 2026-12-16).
// Auth: x-cleanup-token header whose SHA-256 must match the hash below.
const TOKEN_HASH =
  "32854bf1c65e7d791887a4356f2a39d1fe192a6a556146f53dc0020ed8d163cf";

function authorized(request: NextRequest): boolean {
  const token = request.headers.get("x-cleanup-token") || "";
  const hash = createHash("sha256").update(token).digest("hex");
  const a = Buffer.from(hash);
  const b = Buffer.from(TOKEN_HASH);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: NextRequest) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await request.json().catch(() => ({}));
  const { title, slug, metaDescription, markdownContent, imageUrl, publish } = body;
  if (!title || !slug || !markdownContent) {
    return NextResponse.json(
      { error: "title, slug, markdownContent required" },
      { status: 400 }
    );
  }
  const cleanSlug = String(slug)
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 200);
  const supabase = createAdminClient();
  const { data: existing } = await supabase
    .from("posts")
    .select("id")
    .eq("slug", cleanSlug)
    .maybeSingle();
  if (existing) {
    return NextResponse.json({ error: "slug already exists" }, { status: 409 });
  }
  let finalMarkdown = String(markdownContent);
  if (diagramBase64) {
    const dBytes = Buffer.from(String(diagramBase64), "base64");
    if (dBytes.length === 0 || dBytes.length > 6 * 1024 * 1024) {
      return NextResponse.json({ error: "diagramBase64 empty or over 6 MB" }, { status: 400 });
    }
    let dExt = ""; let dType = "";
    if (dBytes.length > 12 && dBytes.toString("ascii", 0, 4) === "RIFF" && dBytes.toString("ascii", 8, 12) === "WEBP") { dExt = "webp"; dType = "image/webp"; }
    else if (dBytes[0] === 0xff && dBytes[1] === 0xd8) { dExt = "jpg"; dType = "image/jpeg"; }
    else if (dBytes[0] === 0x89 && dBytes.toString("ascii", 1, 4) === "PNG") { dExt = "png"; dType = "image/png"; }
    else return NextResponse.json({ error: "diagramBase64 must be webp, jpeg or png" }, { status: 400 });
    const dPath = `${cleanSlug}-diagram.${dExt}`;
    const { error: dErr } = await supabase.storage.from("blog-images").upload(dPath, dBytes, { contentType: dType, upsert: true });
    if (dErr) return NextResponse.json({ error: `diagram upload failed: ${dErr.message}` }, { status: 500 });
    const { data: dPub } = supabase.storage.from("blog-images").getPublicUrl(dPath);
    finalMarkdown = finalMarkdown.split("{{DIAGRAM_IMAGE}}").join(dPub.publicUrl);
  }
  const { data, error } = await supabase
    .from("posts")
    .insert({
      title,
      slug: cleanSlug,
      meta_description: metaDescription || null,
      content_markdown: finalMarkdown,
      image_url: imageUrl || null,
      is_published: publish !== false,
      published_at: publish !== false ? new Date().toISOString() : null,
    })
    .select("id, slug, is_published")
    .single();
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true, post: data });
}
