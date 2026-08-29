import { NextRequest, NextResponse } from "next/server";

import { searchManga } from "@/lib/mangadex";

export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;

    const query =
      params.get("q") || params.get("query") || params.get("title") || "";

    const genre = params.get("genre") || undefined;

    const mature =
      params.get("mature") === "true" || params.get("mature") === "1";

    if (!query.trim()) {
      return NextResponse.json([]);
    }

    console.log("NicoMori search:", {
      query,
      mature,
      genre,
    });

    const results = await searchManga(query, mature, genre);

    return NextResponse.json(results);
  } catch (error) {
    console.error("Search API error:", error);

    return NextResponse.json(
      {
        error: "Failed to search MangaDex.",
      },
      {
        status: 500,
      },
    );
  }
}
