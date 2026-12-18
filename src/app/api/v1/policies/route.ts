import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const revalidate = 0;

/**
 * Public API serving live published legal & privacy policy documents
 * for the Cart2Class mobile app (offline-cached on device).
 */
export async function GET() {
  try {
    const admin = createAdminClient();
    const [{ data: docs }, { data: versions }] = await Promise.all([
      admin.from("policy_documents").select("id,slug,title").order("slug"),
      admin
        .from("policy_versions")
        .select("document_id,title,content_markdown,effective_at,published_at,status")
        .eq("status", "published")
        .order("published_at", { ascending: false }),
    ]);

    const latestByDoc = new Map<
      string,
      {
        title: string;
        content_markdown: string;
        effective_at: string | null;
        published_at: string | null;
      }
    >();
    for (const v of versions ?? []) {
      const docId = v.document_id as string;
      if (!latestByDoc.has(docId)) {
        latestByDoc.set(docId, {
          title: v.title as string,
          content_markdown: (v.content_markdown as string) || "",
          effective_at: (v.effective_at as string | null) ?? null,
          published_at: (v.published_at as string | null) ?? null,
        });
      }
    }

    const policies = (docs ?? []).map((doc) => {
      const latest = latestByDoc.get(doc.id as string);
      return {
        slug: doc.slug as string,
        title: latest?.title || (doc.title as string),
        contentMarkdown: latest?.content_markdown || "",
        effectiveAt: latest?.effective_at ?? null,
        publishedAt: latest?.published_at ?? null,
      };
    });

    return NextResponse.json(
      { policies },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        },
      }
    );
  } catch (err) {
    console.error("GET /api/v1/policies failed:", err);
    return NextResponse.json(
      { error: "Could not load policies.", policies: [] },
      { status: 500 }
    );
  }
}
