import { NextRequest } from "next/server";

export const runtime = "nodejs";

const ALLOWED_HOST = "uploads.mangadex.org";

export async function GET(request: NextRequest) {
  const raw = request.nextUrl.searchParams.get("url");

  if (!raw) {
    return new Response("Missing url", { status: 400 });
  }

  let target: URL;

  try {
    target = new URL(raw);
  } catch {
    return new Response("Bad url", { status: 400 });
  }

  // Only proxy MangaDex covers (prevents this becoming an open proxy).
  if (target.protocol !== "https:" || target.hostname !== ALLOWED_HOST) {
    return new Response("Host not allowed", { status: 400 });
  }

  try {
    const upstream = await fetch(target.toString(), {
      headers: {
        "User-Agent": "NicoMori/1.0 (https://nicomori.vercel.app)",
        Accept: "image/avif,image/webp,image/*,*/*;q=0.8",
      },
      // no Referer is sent from the server
    });

    if (!upstream.ok || !upstream.body) {
      return new Response("Upstream error", { status: upstream.status || 502 });
    }

    return new Response(upstream.body, {
      status: 200,
      headers: {
        "Content-Type": upstream.headers.get("content-type") || "image/jpeg",
        "Cache-Control":
          "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400",
      },
    });
  } catch (error) {
    console.error("Image proxy failed:", error);

    return new Response("Proxy failed", { status: 502 });
  }
}
