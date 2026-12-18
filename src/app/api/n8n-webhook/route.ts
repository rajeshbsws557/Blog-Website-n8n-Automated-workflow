import { NextRequest, NextResponse } from "next/server";
import { rateLimited, payloadTooLarge } from "@/lib/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { nanoid } from "nanoid";
import { timingSafeEqual } from "crypto";

/**
 * Timing-safe string comparison to prevent timing attacks on API key.
 */
function safeCompare(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  return timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

export async function POST(request: NextRequest) {
  if (payloadTooLarge(request, 2097152)) return NextResponse.json({ error: "Payload too large" }, { status: 413 });
  if (rateLimited(request, "webhook", 30)) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  try {
    // 1. Verify the API key (timing-safe to prevent side-channel attacks)
    const apiKey = request.headers.get("x-n8n-api-key") || "";
    const expectedKey = process.env.N8N_API_SECRET || "";

    if (!expectedKey || !apiKey || !safeCompare(apiKey, expectedKey)) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    // 2. Parse the request body
    const body = await request.json();
    const { title, slug, metaDescription, markdownContent, imageUrl } = body;

    // 3. Validate required fields
    if (!title || !slug || !markdownContent) {
      return NextResponse.json(
        {
          error: "Bad Request: title, slug, and markdownContent are required",
          received: { title: !!title, slug: !!slug, markdownContent: !!markdownContent },
        },
        { status: 400 }
      );
    }

    // Sanitize slug: only allow alphanumeric, hyphens, and underscores
    const sanitizedSlug = String(slug)
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 200);

    if (!sanitizedSlug) {
      return NextResponse.json(
        { error: "Bad Request: slug is invalid after sanitization" },
        { status: 400 }
      );
    }

    // 4. Initialize Supabase admin client (bypasses RLS)
    const supabase = createAdminClient();

    // 5. Handle duplicate slugs — check if slug exists, append nanoid if so
    let finalSlug = sanitizedSlug;
    const { data: existingPost } = await supabase
      .from("posts")
      .select("id")
      .eq("slug", sanitizedSlug)
      .maybeSingle();

    if (existingPost) {
      finalSlug = `${sanitizedSlug}-${nanoid(6)}`;
    }

    // 6. Insert the post
    const { data: newPost, error: insertError } = await supabase
      .from("posts")
      .insert({
        title,
        slug: finalSlug,
        meta_description: metaDescription || null,
        content_markdown: markdownContent,
        image_url: imageUrl || null,
        is_published: true,
        published_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (insertError) {
      console.error("Supabase insert error:", insertError);
      return NextResponse.json(
        { error: "Failed to create post" },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Post created successfully",
        post: {
          id: newPost.id,
          slug: newPost.slug,
          title: newPost.title,
          published_at: newPost.published_at,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Webhook error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// Return method not allowed for non-POST requests
export async function GET() {
  return NextResponse.json(
    { error: "Method not allowed. Use POST." },
    { status: 405 }
  );
}
