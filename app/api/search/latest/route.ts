import { NextRequest, NextResponse } from "next/server";

import { getLatestManga } from "@/lib/mangadex";

export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;

    const mature =
      params.get("mature") === "1" || params.get("mature") === "true";

    const genre = params.get("genre") || undefined;

    const results = await getLatestManga(mature, genre);

    return NextResponse.json(results);
  } catch (error) {
    console.error("Latest manga API error:", error);

    return NextResponse.json(
      {
        error: "Failed to load latest manga.",
      },
      {
        status: 500,
      },
    );
  }
}
