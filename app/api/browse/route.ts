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

const GENRES = [
  "Action",
  "Adventure",
  "Comedy",
  "Drama",
  "Fantasy",
  "Romance",
  "Mystery",
  "Psychological",
  "Horror",
  "Historical",
  "Sci-Fi",
  "Slice of Life",
  "Sports",
  "Isekai",
];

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
    title: getTitle(attributes.title),
    cover: getCover(item.id, item.relationships || []),
    contentRating: attributes.contentRating || "safe",
    genres,
  };
}

/* =========================================================
   MANGADEX TAGS
========================================================= */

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

/* =========================================================
   GENRE MANGA
========================================================= */

async function getGenreManga(
  tagId: string,
  includeMature: boolean,
  limit = 70,
) {
  const params = new URLSearchParams();

  params.set("limit", String(limit));

  params.append("availableTranslatedLanguage[]", "en");

  params.set("hasAvailableChapters", "true");

  params.append("includes[]", "cover_art");

  params.append("includedTags[]", tagId);

  params.set("order[latestUploadedChapter]", "desc");

  params.append("contentRating[]", "safe");

  params.append("contentRating[]", "suggestive");

  if (includeMature) {
    params.append("contentRating[]", "erotica");

    params.append("contentRating[]", "pornographic");
  }

  const response = await mdFetch(`${API_URL}/manga?${params.toString()}`, {
    cache: "no-store",
  });

  if (!response.ok) {
    const errorText = await response.text();

    console.error("Genre manga request failed:", response.status, errorText);

    return [];
  }

  const result = await response.json();

  if (!Array.isArray(result?.data)) {
    return [];
  }

  return result.data.map(mapManga);
}

/* =========================================================
   MATURE MANGA
========================================================= */

async function getMatureManga(limit = 70) {
  const params = new URLSearchParams();

  params.set("limit", String(limit));

  params.append("availableTranslatedLanguage[]", "en");

  params.set("hasAvailableChapters", "true");

  params.append("includes[]", "cover_art");

  params.set("order[latestUploadedChapter]", "desc");

  params.append("contentRating[]", "erotica");

  params.append("contentRating[]", "pornographic");

  const response = await mdFetch(`${API_URL}/manga?${params.toString()}`, {
    cache: "no-store",
  });

  if (!response.ok) {
    return [];
  }

  const result = await response.json();

  if (!Array.isArray(result?.data)) {
    return [];
  }

  return result.data.map(mapManga);
}

/* =========================================================
   BROWSE API
========================================================= */

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;

    const mature =
      searchParams.get("mature") === "1" ||
      searchParams.get("mature") === "true";

    const requestedGenre = searchParams.get("genre");

    /*
     * Get MangaDex tags so we can convert
     * "Action", "Romance", etc. into their
     * actual MangaDex tag IDs.
     */
    const tags = await getTags();

    const tagMap = new Map<string, string>();

    for (const tag of tags) {
      const name = tag.attributes?.name?.en;

      if (name) {
        tagMap.set(name, tag.id);
      }
    }

    /*
     * =====================================================
     * SPECIFIC GENRE
     * =====================================================
     *
     * Example:
     *
     * /api/browse?genre=Action
     *
     * Instead of returning every genre section,
     * return ONLY Action.
     */

    if (requestedGenre) {
      /*
       * Special 18+ category.
       */
      if (
        requestedGenre === "18+ / Mature" ||
        requestedGenre === "Mature" ||
        requestedGenre === "18+"
      ) {
        /*
         * Never expose mature content unless
         * the user's 18+ preference is enabled.
         */
        if (!mature) {
          return NextResponse.json({
            sections: [],
          });
        }

        const matureManga = await getMatureManga(70);

        return NextResponse.json({
          sections: [
            {
              name: "18+ / Mature",
              manga: matureManga,
              mature: true,
            },
          ],
        });
      }

      const normalizedGenre = GENRES.find(
        (genre) => genre.toLowerCase() === requestedGenre.toLowerCase(),
      );

      if (!normalizedGenre) {
        return NextResponse.json({
          sections: [],
        });
      }

      const tagId = tagMap.get(normalizedGenre);

      if (!tagId) {
        return NextResponse.json({
          sections: [],
        });
      }

      const manga = await getGenreManga(tagId, mature, 70);

      return NextResponse.json({
        sections: [
          {
            name: normalizedGenre,
            manga,
          },
        ],
      });
    }

    /*
     * =====================================================
     * NORMAL BROWSE
     * =====================================================
     *
     * No genre was selected, so show all genre rows.
     */

    const sections = [];

    for (const genre of GENRES) {
      const tagId = tagMap.get(genre);

      if (!tagId) {
        continue;
      }

      const manga = await getGenreManga(tagId, mature, 12);

      sections.push({
        name: genre,
        manga,
      });
    }

    /*
     * Add the dedicated mature section only
     * when 18+ is enabled.
     */
    if (mature) {
      const matureManga = await getMatureManga(12);

      sections.push({
        name: "18+ / Mature",
        manga: matureManga,
        mature: true,
      });
    }

    return NextResponse.json({
      sections,
    });
  } catch (error) {
    console.error("Browse API failed:", error);

    return NextResponse.json(
      {
        error: "Unable to load Browse.",
        sections: [],
      },
      {
        status: 500,
      },
    );
  }
}
