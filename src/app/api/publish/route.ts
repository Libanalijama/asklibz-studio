import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/store";
import type { Platform } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = readDb();
  const { postizApiUrl, postizApiKey } = db.settings;
  if (!postizApiUrl || !postizApiKey) {
    return NextResponse.json({
      connected: false,
      integrations: [],
    });
  }

  try {
    const base = postizApiUrl.replace(/\/$/, "");
    const res = await fetch(`${base}/public/v1/integrations`, {
      headers: { Authorization: postizApiKey },
    });
    if (!res.ok) {
      return NextResponse.json({
        connected: false,
        error: `Postiz returned HTTP ${res.status}`,
        integrations: [],
      });
    }
    const integrations = await res.json();
    return NextResponse.json({
      connected: true,
      integrations: Array.isArray(integrations) ? integrations : [],
    });
  } catch (err) {
    return NextResponse.json({
      connected: false,
      error: err instanceof Error ? err.message : "Could not reach Postiz",
      integrations: [],
    });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      cardId: string;
      platforms: Platform[];
      scheduledFor: string;
      publishTitle: string;
      publishCaption: string;
      mode: "local" | "postiz";
      postizIntegrationIds?: string[];
    };

    if (!body.cardId) {
      return NextResponse.json({ error: "cardId required" }, { status: 400 });
    }

    const db = readDb();
    const idx = db.cards.findIndex((c) => c.id === body.cardId);
    if (idx === -1) {
      return NextResponse.json({ error: "Card not found" }, { status: 404 });
    }

    let postizPostId: string | undefined;

    if (body.mode === "postiz") {
      const { postizApiUrl, postizApiKey } = db.settings;
      if (!postizApiUrl || !postizApiKey) {
        return NextResponse.json(
          { error: "Configure Postiz API URL & Key in Models & Costs first." },
          { status: 400 }
        );
      }

      const base = postizApiUrl.replace(/\/$/, "");
      const postRes = await fetch(`${base}/public/v1/posts`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: postizApiKey,
        },
        body: JSON.stringify({
          type: "schedule",
          date: body.scheduledFor,
          shortLink: false,
          tags: [],
          posts: (body.postizIntegrationIds || []).map((integrationId) => ({
            integration: { id: integrationId },
            value: [
              {
                content: `${body.publishTitle}\n\n${body.publishCaption}`.trim(),
                image: [],
              },
            ],
          })),
        }),
      });

      if (!postRes.ok) {
        const errText = await postRes.text();
        return NextResponse.json(
          { error: `Postiz publish failed (${postRes.status}): ${errText}` },
          { status: 502 }
        );
      }
      const postData = await postRes.json();
      postizPostId = String(postData?.id || postData?.[0]?.postId || "scheduled");
    }

    db.cards[idx] = {
      ...db.cards[idx],
      platforms: body.platforms?.length ? body.platforms : db.cards[idx].platforms,
      scheduledFor: body.scheduledFor,
      publishTitle: body.publishTitle,
      publishCaption: body.publishCaption,
      postizPostId: postizPostId || db.cards[idx].postizPostId,
      stage: "scheduled",
      updatedAt: new Date().toISOString(),
    };
    writeDb(db);

    return NextResponse.json({
      card: db.cards[idx],
      mode: body.mode,
      postizPostId,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Schedule failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
