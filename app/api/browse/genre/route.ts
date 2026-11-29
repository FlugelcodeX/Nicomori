import { NextRequest, NextResponse } from "next/server";

const API_URL = "https://api.mangadex.org";

function mdFetch(url: string, init: RequestInit = {}) {
  return fetch(url, {
    ...init,
    headers: {
      "User-Agent": "NicoMori/1.0 (https://nicomori.vercel.app)",
      Accept: "application/json",
      ...(init.headers || {}),
    },
  });
}

type MangaItem = {
  id: string;
  title: string;
  cover: string;
  contentRating: string;
  genres: string[];
};

function getTitle(title: Record<string, string> = {}) {
  return (
    title.en ||
    title["ja-ro"] ||
    title.ja ||
    Object.values(title)[0] ||
    "Unknown Title"
  );
}

function getCover(mangaId: string, relationships: any[] = []) {
  const cover = relationships.find((item) => item.type === "cover_art");

  const fileName = cover?.attributes?.fileName;

  if (!fileName) {
    return "";
  }

  return `https://uploads.mangadex.org/covers/${mangaId}/${fileName}`;
}

function mapManga(item: any): MangaItem {
  const attributes = item.attributes || {};

  const genres = (attributes.tags || [])
    .filter((tag: any) => tag.attributes?.group === "genre")
    .map(
      (tag: any) =>
        tag.attributes?.name?.en ||
        Object.values(tag.attributes?.name || {})[0],
    )
    .filter(Boolean) as string[];

  return {
    id: item.id,
    title: getTitle(attributes.title || {}),
    cover: getCover(item.id, item.relationships || []),
    contentRating: attributes.contentRating || "safe",
    genres,
  };
}

async function getTags() {
  const response = await mdFetch(`${API_URL}/manga/tag`, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`MangaDex tag request failed: ${response.status}`);
  }

  const result = await response.json();

  return result.data || [];
}

async function getManga(params: URLSearchParams) {
  const response = await mdFetch(`${API_URL}/manga?${params.toString()}`, {
    cache: "no-store",
  });

  if (!response.ok) {
    const errorText = await response.text();

    console.error("MangaDex manga request failed:", response.status, errorText);

    return {
      manga: [],
      total: 0,
    };
  }

  const result = await response.json();

  if (!Array.isArray(result?.data)) {
    return {
      manga: [],
      total: 0,
    };
  }

  return {
    manga: result.data.map(mapManga),
    total: typeof result.total === "number" ? result.total : result.data.length,
  };
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;

    const genre = searchParams.get("genre")?.trim() || "";

    const mature =
      searchParams.get("mature") === "1" ||
      searchParams.get("mature") === "true";

    const requestedLimit = Number(searchParams.get("limit") || "70");

    const requestedOffset = Number(searchParams.get("offset") || "0");

    const limit = Math.min(Math.max(requestedLimit, 1), 100);

    const offset = Math.max(requestedOffset, 0);

    if (!genre) {
      return NextResponse.json({
        genre: "",
        manga: [],
        total: 0,
        limit,
        offset,
        hasNext: false,
        mature,
      });
    }

    /*
     * =====================================================
     * 18+ / MATURE CATEGORY
     *
     * This is NOT a MangaDex genre/tag.
     * It is a special NicoMori category.
     * =====================================================
     */

    const isMatureCategory =
      genre.toLowerCase() === "18+ / mature".toLowerCase() ||
      genre.toLowerCase() === "18+ / mature".replace("+", "%2B").toLowerCase();

    if (isMatureCategory) {
      /*
       * Never allow the mature category to
       * accidentally expose itself when 18+
       * is disabled.
       */
      if (!mature) {
        return NextResponse.json({
          genre,
          manga: [],
          total: 0,
          limit,
          offset,
          hasNext: false,
          mature: false,
        });
      }

      const params = new URLSearchParams();

      params.set("limit", String(limit));

      params.set("offset", String(offset));

      params.append("availableTranslatedLanguage[]", "en");

  params.set("hasAvailableChapters", "true");

      params.append("includes[]", "cover_art");

      params.set("order[latestUploadedChapter]", "desc");

      /*
       * Only mature ratings.
       */
      params.append("contentRating[]", "erotica");

      params.append("contentRating[]", "pornographic");

      const result = await getManga(params);

      const hasNext = offset + result.manga.length < result.total;

      return NextResponse.json({
        genre: "18+ / Mature",
        manga: result.manga,
        total: result.total,
        limit,
        offset,
        hasNext,
        mature: true,
      });
    }

    /*
     * =====================================================
     * NORMAL GENRE
     * =====================================================
     */

    const tags = await getTags();

    const tag = tags.find(
      (item: any) =>
        item.attributes?.name?.en?.toLowerCase() === genre.toLowerCase(),
    );

    if (!tag) {
      return NextResponse.json({
        genre,
        manga: [],
        total: 0,
        limit,
        offset,
        hasNext: false,
        mature,
      });
    }

    const params = new URLSearchParams();

    params.set("limit", String(limit));

    params.set("offset", String(offset));

    params.append("availableTranslatedLanguage[]", "en");

  params.set("hasAvailableChapters", "true");

    params.append("includes[]", "cover_art");

    params.append("includedTags[]", tag.id);

    params.set("order[latestUploadedChapter]", "desc");

    /*
     * Standard content.
     */
    params.append("contentRating[]", "safe");

    params.append("contentRating[]", "suggestive");

    /*
     * Add mature content to normal
     * genre pages when 18+ is enabled.
     */
    if (mature) {
      params.append("contentRating[]", "erotica");

      params.append("contentRating[]", "pornographic");
    }

    const result = await getManga(params);

    const hasNext = offset + result.manga.length < result.total;

    return NextResponse.json({
      genre,
      manga: result.manga,
      total: result.total,
      limit,
      offset,
      hasNext,
      mature,
    });
  } catch (error) {
    console.error("Genre Browse API failed:", error);

    return NextResponse.json(
      {
        error: "Unable to load this genre.",
        genre: "",
        manga: [],
        total: 0,
        limit: 70,
        offset: 0,
        hasNext: false,
        mature: false,
      },
      {
        status: 500,
      },
    );
  }
}
