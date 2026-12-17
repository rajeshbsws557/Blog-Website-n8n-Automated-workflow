import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createHash, timingSafeEqual } from "crypto";

// One-time maintenance endpoint (added 2026-12-16, to be removed after use).
// Auth: x-cleanup-token header whose SHA-256 must match the hash below.
const TOKEN_HASH =
  "32854bf1c65e7d791887a4356f2a39d1fe192a6a556146f53dc0020ed8d163cf";

const NEW_BIO = `---

**About the author:** Rajesh Biswas is a Full-Stack, Mobile & Cloud Systems Developer from Barishal, Bangladesh, Head of IT at Bosmogram and BU ISSF, and Founder of TrickApps. He builds with Flutter, Next.js, Supabase, and n8n automation, and writes practical tutorials from real projects at Daily Developer Insights.`;

function authorized(request: NextRequest): boolean {
  const token = request.headers.get("x-cleanup-token") || "";
  const hash = createHash("sha256").update(token).digest("hex");
  const a = Buffer.from(hash);
  const b = Buffer.from(TOKEN_HASH);
  return a.length === b.length && timingSafeEqual(a, b);
}

function cleanContent(md: string): { text: string; bio: boolean; anecdote: boolean } {
  let text = md;
  let bio = false;
  let anecdote = false;

  // Cut fabricated author/persona tail blocks (multiple invented personas found)
  const tailMarkers = [
    /\n#{0,4}\s*\**\s*Author Bio\b/i,
    /\n#{0,4}\s*\**\s*About the [Aa]uthor\b/,
    /\n\*?Questions\? Reach out/i,
    /\n[-*]\s*Contact:\s*\[/i,
    /\n>\s*[A-Z][a-z]+ [A-Z][a-z'’]+ is an? (?:Principal|Senior|Lead|Staff)\b/,
    /\n#{0,4}\s*\**\s*(?:Avi Kravitz|Roy Bergman|Jamie O)/i,
  ];
  let cut = -1;
  for (const re of tailMarkers) {
    const m = text.search(re);
    if (m > text.length * 0.4 && (cut === -1 || m < cut)) cut = m;
  }
  if (cut > 0) {
    text = text.slice(0, cut) + "\n";
    bio = true;
  }

  // Strip fabricated first-person anecdote sections with explicit headings
  const anecdoteRe =
    /\n#{1,4}\s*[^\n]*(?:from the trenches|war story|my experience|lessons from the field|real-world story|anecdote)[^\n]*\n[\s\S]*?(?=\n#{1,4}\s|\n---\s*\n|$)/gi;
  if (anecdoteRe.test(text)) {
    text = text.replace(anecdoteRe, "\n");
    anecdote = true;
  }

  // Remove remaining persona/composite lines anywhere
  text = text
    .split("\n")
    .filter(
      (line) =>
        !/akravitz|avikravitz|roybergman|jamieoneil|composite anonymized|composite incidents/i.test(line)
    )
    .join("\n");

  text = text.replace(/\n{3,}/g, "\n\n").trimEnd() + "\n\n" + NEW_BIO + "\n";
  return { text, bio, anecdote };
}

export async function POST(request: NextRequest) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await request.json().catch(() => ({}));
  const mode = body.mode || "dry-run";
  const limit = Math.min(Number(body.limit) || 20, 60);
  const supabase = createAdminClient();

  const { data: posts, error } = await supabase
    .from("posts")
    .select("id, slug, title, content_markdown, image_url")
    .order("published_at", { ascending: false })
    .limit(500);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (mode === "dry-run") {
    const imgCounts = new Map<string, number>();
    let bioCount = 0;
    let mdImgCount = 0;
    for (const p of posts) {
      if (/Avi Kravitz/i.test(p.content_markdown || "")) bioCount++;
      if (p.image_url) imgCounts.set(p.image_url, (imgCounts.get(p.image_url) || 0) + 1);
      mdImgCount += (p.content_markdown?.match(/!\[[^\]]*\]\(https?:[^)]+\)/g) || []).length;
    }
    const dupImages = [...imgCounts.entries()]
      .filter(([, c]) => c > 1)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([url, count]) => ({ url, count }));
    return NextResponse.json({
      total: posts.length,
      withFakeBio: bioCount,
      uniqueHeroImages: imgCounts.size,
      duplicateHeroImages: dupImages,
      markdownImages: mdImgCount,
      sampleTitles: posts.slice(0, 5).map((p) => p.title),
      termCounts: Object.fromEntries(["Avi","Kravitz","OSCP","DevSecOps","Stripe","unicorn","Author Bio","About the author","Rajesh"].map(t=>[t,posts.filter(p=>(p.content_markdown||"").toLowerCase().includes(t.toLowerCase())).length])),
      tails: posts.slice(0,3).map(p=>(p.content_markdown||"").slice(-500)),
    });
  }

  if (mode === "clean") {
    let updated = 0;
    let bios = 0;
    let anecdotes = 0;
    for (const p of posts) {
      const { text, bio, anecdote } = cleanContent(p.content_markdown || "");
      if (text !== p.content_markdown) {
        const { error: upErr } = await supabase
          .from("posts")
          .update({ content_markdown: text })
          .eq("id", p.id);
        if (!upErr) {
          updated++;
          if (bio) bios++;
          if (anecdote) anecdotes++;
        }
      }
    }
    return NextResponse.json({ updated, biosReplaced: bios, anecdoteSectionsRemoved: anecdotes });
  }

  if (mode === "reimage") {
    const cfToken = process.env.CLOUDFLARE_API_TOKEN;
    const cfAccount =
      process.env.CLOUDFLARE_ACCOUNT_ID || "b333b68f4980044071b3a12ddf21b78d";
    if (!cfToken) {
      return NextResponse.json({ error: "CLOUDFLARE_API_TOKEN missing" }, { status: 500 });
    }
    // Ensure public bucket exists
    const { data: buckets } = await supabase.storage.listBuckets();
    if (!buckets?.some((b) => b.name === "blog-images")) {
      await supabase.storage.createBucket("blog-images", { public: true });
    }
    // Posts whose hero image is duplicated or missing, newest first
    const imgCounts = new Map<string, number>();
    for (const p of posts) {
      if (p.image_url) imgCounts.set(p.image_url, (imgCounts.get(p.image_url) || 0) + 1);
    }
    const targets = posts
      .filter((p) => !(p.image_url || "").includes("/blog-images/"))
      .slice(0, limit);
    const results: Array<{ slug: string; ok: boolean; error?: string }> = [];
    for (const p of targets) {
      try {
        const safeTitle = p.title.replace(/hacker|backdoor|malware|exploit|attack|breach|steal|weapon/gi, "security");
        const prompt = `Eye-catching editorial illustration about ${safeTitle}. Modern software technology concept art, vibrant gradient colors, clean composition, abstract digital shapes, no text, no words, no letters, no people.`;
        const form = new FormData();
        form.append("prompt", prompt);
        form.append("width", "1216");
        form.append("height", "640");
        const cfRes = await fetch(
          `https://api.cloudflare.com/client/v4/accounts/${cfAccount}/ai/run/@cf/black-forest-labs/flux-2-klein-4b`,
          {
            method: "POST",
            headers: { Authorization: `Bearer ${cfToken}` },
            body: form,
          }
        );
        const cfJson = await cfRes.json();
        const b64 = cfJson?.result?.image;
        if (!b64) throw new Error(`cloudflare ${cfRes.status}`);
        const bytes = Buffer.from(b64, "base64");
        const path = `${p.slug}.jpg`;
        const { error: upErr } = await supabase.storage
          .from("blog-images")
          .upload(path, bytes, { contentType: "image/jpeg", upsert: true });
        if (upErr) throw new Error(upErr.message);
        const { data: pub } = supabase.storage.from("blog-images").getPublicUrl(path);
        const { error: dbErr } = await supabase
          .from("posts")
          .update({ image_url: pub.publicUrl })
          .eq("id", p.id);
        if (dbErr) throw new Error(dbErr.message);
        results.push({ slug: p.slug, ok: true });
      } catch (e) {
        results.push({ slug: p.slug, ok: false, error: String(e).slice(0, 160) });
      }
    }
    const remaining = posts.filter(
      (p) => !(p.image_url || "").includes("/blog-images/")
    ).length;
    return NextResponse.json({
      attempted: results.length,
      succeeded: results.filter((r) => r.ok).length,
      remainingBeforeBatch: remaining,
      failures: results.filter((r) => !r.ok).slice(0, 5),
    });
  }

  if (mode === "set-image") {
    const slug = String(body.slug || "");
    const b64 = String(body.imageBase64 || "");
    if (!slug || !b64) return NextResponse.json({ error: "slug and imageBase64 required" }, { status: 400 });
    const bytes = Buffer.from(b64, "base64");
    const path = `${slug}.webp`;
    const { error: upErr } = await supabase.storage.from("blog-images").upload(path, bytes, { contentType: "image/webp", upsert: true });
    if (upErr) return NextResponse.json({ error: upErr.message }, { status: 500 });
    const { data: pub } = supabase.storage.from("blog-images").getPublicUrl(path);
    const { error: dbErr } = await supabase.from("posts").update({ image_url: pub.publicUrl }).eq("slug", slug);
    if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 });
    return NextResponse.json({ ok: true, slug, url: pub.publicUrl });
  }

  if (mode === "archive-action") {
    const deleteSlugs: string[] = Array.isArray(body.deleteSlugs) ? body.deleteSlugs.map(String) : [];
    const unpublishSlugs: string[] = Array.isArray(body.unpublishSlugs) ? body.unpublishSlugs.map(String) : [];
    let deleted = 0; let unpublished = 0; const errors: string[] = [];
    for (let i = 0; i < deleteSlugs.length; i += 50) {
      const chunk = deleteSlugs.slice(i, i + 50);
      const { data, error } = await supabase.from("posts").delete().in("slug", chunk).select("slug");
      if (error) errors.push(error.message); else deleted += data?.length || 0;
    }
    for (let i = 0; i < unpublishSlugs.length; i += 50) {
      const chunk = unpublishSlugs.slice(i, i + 50);
      const { data, error } = await supabase.from("posts").update({ is_published: false }).in("slug", chunk).select("slug");
      if (error) errors.push(error.message); else unpublished += data?.length || 0;
    }
    const { count } = await supabase.from("posts").select("*", { count: "exact", head: true });
    const { count: pubCount } = await supabase.from("posts").select("*", { count: "exact", head: true }).eq("is_published", true);
    return NextResponse.json({ ok: errors.length === 0, deleted, unpublished, totalRemaining: count, publishedRemaining: pubCount, errors });
  }

  return NextResponse.json({ error: "Unknown mode" }, { status: 400 });
}
