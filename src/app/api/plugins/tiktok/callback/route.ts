import { NextRequest, NextResponse } from "next/server";
import { exchangeTikTokCode } from "@/lib/tiktok";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const error = searchParams.get("error");
  const errorDesc = searchParams.get("error_description");

  if (error || !code) {
    const msg = encodeURIComponent(errorDesc || error || "Authorization canceled");
    return NextResponse.redirect(
      new URL(`/?tiktok_error=${msg}`, "http://localhost:3000")
    );
  }

  const result = await exchangeTikTokCode(code, state);
  if (!result.ok) {
    const msg = encodeURIComponent(result.error || "Token exchange failed");
    return NextResponse.redirect(
      new URL(`/?tiktok_error=${msg}`, "http://localhost:3000")
    );
  }

  return NextResponse.redirect(
    new URL("/?tiktok=connected", "http://localhost:3000")
  );
}
