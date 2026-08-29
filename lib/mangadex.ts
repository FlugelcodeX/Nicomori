import { Chapter, Manga, ReaderContext } from "@/types/manga";

const API_URL = "https://api.mangadex.org";

const DEFAULT_LIMIT = 20;
const CHAPTER_PAGE_SIZE = 100;

/* =========================================================
   HELPERS
========================================================= */

function getTitle(title: Record<string, string>): string {
  return (
    title.en ||
    title["ja-ro"] ||
    title.ja ||
    Object.values(title)[0] ||
    "Unknown Title"
  );
}

function getDescription(
  description: Record<string, string> | undefined,
): string {
  if (!description) {
    return "No description available.";
  }

  return (
    description.en ||
    Object.values(description)[0] ||
    "No description available."
  );
}
function getCoverUrl(mangaId: string, relationships: any[] = []): string {
  const cover = relationships.find(
    (relationship) => relationship.type === "cover_art",
  );

  const fileName = cover?.attributes?.fileName;

  if (!fileName) {
    return "";
  }

  const url = `https://uploads.mangadex.org/covers/${mangaId}/${fileName}`;

  console.log("MangaDex cover:", {
    mangaId,
    fileName,
    url,
  });

  return url;
}

function getGenres(tags: any[] = []): string[] {
  return tags
    .filter((tag) => tag.attributes?.group === "genre")
    .map(
      (tag) =>
        tag.attributes?.name?.en ||
        Object.values(tag.attributes?.name || {})[0],
    )
    .filter(Boolean) as string[];
}

function mangaFromData(item: any): Manga {
  const attributes = item?.attributes || {};

  return {
    id: item.id,

    title: getTitle(attributes.title || {}),

    description: getDescription(attributes.description),

    cover: getCoverUrl(item.id, item.relationships),

    status: attributes.status || null,

    year: attributes.year || null,

    contentRating: attributes.contentRating || "safe",

    genres: getGenres(attributes.tags),
  };
}

function chapterFromData(item: any): Chapter {
  const mangaRelationship = item.relationships?.find(
    (relationship: any) => relationship.type === "manga",
  );

  const attributes = item.attributes || {};

  return {
    id: item.id,

    mangaId: mangaRelationship?.id,

    title: attributes.title || `Chapter ${attributes.chapter || "?"}`,

    chapter: attributes.chapter ?? null,

    volume: attributes.volume ?? null,

    publishedAt:
      attributes.publishAt || attributes.createdAt || new Date().toISOString(),

    translatedLanguage: attributes.translatedLanguage || "en",
  };
}

/* =========================================================
   CONTENT RATING
========================================================= */

function addContentRatings(params: URLSearchParams, includeMature: boolean) {
  params.append("contentRating[]", "safe");

  params.append("contentRating[]", "suggestive");

  if (includeMature) {
    params.append("contentRating[]", "erotica");

    params.append("contentRating[]", "pornographic");
  }
}

/* =========================================================
   GET MANGA
========================================================= */

export async function getManga(id: string): Promise<Manga | null> {
  try {
    const params = new URLSearchParams();

    params.append("includes[]", "cover_art");
    params.append("includes[]", "author");
    params.append("includes[]", "artist");

    const response = await fetch(
      `${API_URL}/manga/${id}?${params.toString()}`,
      {
        next: {
          revalidate: 300,
        },
      },
    );

    if (!response.ok) {
      console.error("Manga request failed:", response.status);

      return null;
    }

    const result = await response.json();

    if (!result?.data) {
      return null;
    }

    return mangaFromData(result.data);
  } catch (error) {
    console.error("Failed to fetch manga:", error);

    return null;
  }
}

/* =========================================================
   SEARCH MANGA
========================================================= */

export async function searchManga(
  query: string,
  includeMature = false,
  genre?: string,
): Promise<Manga[]> {
  if (!query.trim()) {
    return [];
  }

  try {
    const params = new URLSearchParams();

    params.set("title", query.trim());

    params.set("limit", String(DEFAULT_LIMIT));

    params.append("includes[]", "cover_art");

    params.append("availableTranslatedLanguage[]", "en");

    addContentRatings(params, includeMature);

    if (genre) {
      params.append("includedTags[]", genre);
    }

    params.set("order[relevance]", "desc");

    const response = await fetch(`${API_URL}/manga?${params.toString()}`, {
      cache: "no-store",
    });

    if (!response.ok) {
      console.error("Manga search failed:", response.status);

      return [];
    }

    const result = await response.json();

    if (!Array.isArray(result?.data)) {
      return [];
    }

    return result.data.map(mangaFromData);
  } catch (error) {
    console.error("Manga search failed:", error);

    return [];
  }
}

/* =========================================================
   LATEST MANGA
========================================================= */

export async function getLatestManga(
  includeMature = false,
  genre?: string,
): Promise<Manga[]> {
  try {
    const params = new URLSearchParams();

    params.set("limit", "70");

    params.set("includes[]", "cover_art");

    params.set("order[latestUploadedChapter]", "desc");

    addContentRatings(params, includeMature);

    if (genre) {
      params.append("includedTags[]", genre);
    }

    const response = await fetch(`${API_URL}/manga?${params.toString()}`, {
      cache: "no-store",
    });

    if (!response.ok) {
      const errorText = await response.text();

      console.error("Latest manga failed:", response.status, errorText);

      return [];
    }

    const result = await response.json();

    if (!Array.isArray(result.data)) {
      return [];
    }

    return result.data.map(mangaFromData).slice(0, 70);
  } catch (error) {
    console.error("Latest manga failed:", error);

    return [];
  }
}

/* =========================================================
   LATEST CHAPTER RELEASES
========================================================= */

export async function getLatestChapters(
  includeMature = false,
  genre?: string,
): Promise<
  Array<{
    chapter: Chapter;
    manga: Manga;
  }>
> {
  try {
    const chapterParams = new URLSearchParams();

    chapterParams.set("limit", "70");

    chapterParams.append("translatedLanguage[]", "en");

    chapterParams.set("order[publishAt]", "desc");

    chapterParams.append("includes[]", "manga");

    addContentRatings(chapterParams, includeMature);

    const response = await fetch(
      `${API_URL}/chapter?${chapterParams.toString()}`,
      {
        next: {
          revalidate: 120,
        },
      },
    );

    if (!response.ok) {
      const errorText = await response.text();

      console.error(
        "Latest chapter request failed:",
        response.status,
        errorText,
      );

      return [];
    }

    const result = await response.json();

    if (!Array.isArray(result?.data)) {
      return [];
    }

    const results: Array<{
      chapter: Chapter;
      manga: Manga;
    }> = [];

    for (const item of result.data) {
      const chapter = chapterFromData(item);

      const mangaRelationship = item.relationships?.find(
        (relationship: any) => relationship.type === "manga",
      );

      if (!mangaRelationship?.id) {
        continue;
      }

      const mangaData = item.relationships?.find(
        (relationship: any) => relationship.type === "manga",
      );

      if (mangaData?.attributes) {
        const manga = mangaFromData({
          id: mangaData.id,

          attributes: mangaData.attributes,

          relationships: mangaData.relationships || [],
        });

        if (!genre || manga.genres.includes(genre)) {
          results.push({
            chapter,
            manga,
          });
        }

        continue;
      }

      const manga = await getManga(mangaRelationship.id);

      if (!manga) {
        continue;
      }

      if (genre && !manga.genres.includes(genre)) {
        continue;
      }

      results.push({
        chapter,
        manga,
      });
    }

    return results;
  } catch (error) {
    console.error("Latest chapter request failed:", error);

    return [];
  }
}

/* =========================================================
   CHAPTER SORTING
========================================================= */

function chapterNumberValue(chapter: Chapter): number | null {
  if (chapter.chapter === null || chapter.chapter === undefined) {
    return null;
  }

  const value = Number(chapter.chapter);

  return Number.isFinite(value) ? value : null;
}

function sortChaptersDescending(chapters: Chapter[]): Chapter[] {
  return [...chapters].sort((a, b) => {
    const aNumber = chapterNumberValue(a);

    const bNumber = chapterNumberValue(b);

    /*
     * Numeric chapters.
     *
     * Example:
     *
     * 100
     * 99
     * 98
     * 97
     */

    if (aNumber !== null && bNumber !== null) {
      if (aNumber !== bNumber) {
        return bNumber - aNumber;
      }

      return (
        new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
      );
    }

    /*
     * Numeric chapters come
     * before non-numeric chapters.
     */

    if (aNumber !== null && bNumber === null) {
      return -1;
    }

    if (aNumber === null && bNumber !== null) {
      return 1;
    }

    return (
      new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
    );
  });
}

/* =========================================================
   GET CHAPTERS
========================================================= */

export async function getChapters(
  mangaId: string,
  includeMature = false,
): Promise<Chapter[]> {
  try {
    const allChapters: Chapter[] = [];

    let offset = 0;

    while (true) {
      const params = new URLSearchParams();

      params.append("translatedLanguage[]", "en");

      params.set("order[chapter]", "desc");

      params.set("limit", String(CHAPTER_PAGE_SIZE));

      params.set("offset", String(offset));

      params.append("contentRating[]", "safe");

      params.append("contentRating[]", "suggestive");

      if (includeMature) {
        params.append("contentRating[]", "erotica");

        params.append("contentRating[]", "pornographic");
      }

      const url = `${API_URL}/manga/${mangaId}/feed?${params.toString()}`;

      console.log("MangaDex chapter feed:", url);

      const response = await fetch(url, {
        cache: "no-store",
      });

      console.log(
        "MangaDex chapter status:",
        response.status,
        "offset:",
        offset,
      );

      if (!response.ok) {
        const errorText = await response.text();

        console.error(
          "MangaDex chapters request failed:",
          response.status,
          errorText,
        );

        break;
      }

      const result = await response.json();

      if (!Array.isArray(result?.data)) {
        console.error("MangaDex returned no chapter data:", result);

        break;
      }

      const pageChapters = result.data
        .map(chapterFromData)
        .filter((chapter: Chapter) => chapter.mangaId === mangaId);

      allChapters.push(...pageChapters);

      console.log(`MangaDex page returned ${pageChapters.length} chapters.`);

      if (result.data.length < CHAPTER_PAGE_SIZE) {
        break;
      }

      offset += CHAPTER_PAGE_SIZE;

      if (offset >= 5000) {
        console.warn("MangaDex chapter pagination reached safety limit.");

        break;
      }
    }

    /*
     * Remove duplicate IDs.
     */

    const uniqueChapters = Array.from(
      new Map(allChapters.map((chapter) => [chapter.id, chapter])).values(),
    );

    const sortedChapters = sortChaptersDescending(uniqueChapters);

    console.log(
      `MangaDex total chapters found for ${mangaId}:`,
      sortedChapters.length,
    );

    return sortedChapters;
  } catch (error) {
    console.error("Chapter request failed:", error);

    return [];
  }
}

/* =========================================================
   GET SINGLE CHAPTER
========================================================= */

export async function getChapter(chapterId: string): Promise<Chapter | null> {
  try {
    const response = await fetch(`${API_URL}/chapter/${chapterId}`, {
      next: {
        revalidate: 120,
      },
    });

    if (!response.ok) {
      console.error("Chapter request failed:", response.status);

      return null;
    }

    const result = await response.json();

    if (!result?.data) {
      return null;
    }

    return chapterFromData(result.data);
  } catch (error) {
    console.error("Failed to fetch chapter:", error);

    return null;
  }
}

/* =========================================================
   GET CHAPTER PAGES
========================================================= */

export async function getChapterPages(chapterId: string): Promise<string[]> {
  try {
    const response = await fetch(`${API_URL}/at-home/server/${chapterId}`, {
      cache: "no-store",
    });

    if (!response.ok) {
      console.error("Chapter pages request failed:", response.status);

      return [];
    }

    const result = await response.json();

    const baseUrl = result?.baseUrl;

    const hash = result?.chapter?.hash;

    const pages = result?.chapter?.data;

    if (!baseUrl || !hash || !Array.isArray(pages)) {
      return [];
    }

    return pages.map((page: string) => `${baseUrl}/data/${hash}/${page}`);
  } catch (error) {
    console.error("Failed to get chapter pages:", error);

    return [];
  }
}

/* =========================================================
   FIND NEIGHBORING CHAPTERS
========================================================= */

function findNeighboringChapters(
  chapters: Chapter[],
  currentChapter: Chapter,
): {
  previousChapter: Chapter | null;
  nextChapter: Chapter | null;
} {
  /*
   * The chapter list is DESCENDING:
   *
   * index 0 = highest chapter
   * index 1 = next lower chapter
   * index 2 = next lower chapter
   *
   * Example:
   *
   * 105
   * 104
   * 103
   * 102
   * 101
   * 100
   *
   * If reading 103:
   *
   * Previous = 102
   * Next     = 104
   */

  const currentIndex = chapters.findIndex(
    (item) => item.id === currentChapter.id,
  );

  console.log("=================================");

  console.log("READER NAVIGATION");

  console.log("CURRENT:", currentChapter.chapter, currentChapter.id);

  console.log("CURRENT INDEX:", currentIndex);

  if (currentIndex === -1) {
    console.warn("Current chapter was not found inside the chapter feed.");

    return {
      previousChapter: null,
      nextChapter: null,
    };
  }

  /*
   * Because the array is DESCENDING:
   *
   * currentIndex + 1
   * = lower chapter number
   *
   * currentIndex - 1
   * = higher chapter number
   */

  const previousChapter =
    currentIndex + 1 < chapters.length ? chapters[currentIndex + 1] : null;

  const nextChapter = currentIndex - 1 >= 0 ? chapters[currentIndex - 1] : null;

  console.log(
    "PREVIOUS:",
    previousChapter
      ? {
          id: previousChapter.id,
          chapter: previousChapter.chapter,
          title: previousChapter.title,
        }
      : null,
  );

  console.log(
    "NEXT:",
    nextChapter
      ? {
          id: nextChapter.id,
          chapter: nextChapter.chapter,
          title: nextChapter.title,
        }
      : null,
  );

  console.log("=================================");

  return {
    previousChapter,
    nextChapter,
  };
}

/* =========================================================
   READER CONTEXT
========================================================= */

export async function getReaderContext(
  chapterId: string,
): Promise<ReaderContext | null> {
  try {
    /*
     * =====================================================
     * GET CURRENT CHAPTER
     * =====================================================
     */

    const chapter = await getChapter(chapterId);

    if (!chapter) {
      console.error("Reader: chapter could not be loaded.");

      return null;
    }

    if (!chapter.mangaId) {
      console.error("Reader: chapter has no manga ID.");

      return null;
    }

    console.log("=================================");

    console.log("READER CURRENT CHAPTER:", chapter.chapter);

    console.log("READER CURRENT CHAPTER ID:", chapter.id);

    console.log("READER MANGA ID:", chapter.mangaId);

    /*
     * =====================================================
     * GET MANGA
     * =====================================================
     */

    const manga = await getManga(chapter.mangaId);

    if (!manga) {
      console.error("Reader: manga could not be loaded.");

      return null;
    }

    /*
     * =====================================================
     * GET ALL CHAPTERS
     * =====================================================
     *
     * IMPORTANT:
     *
     * true allows the reader to find the
     * current chapter and neighboring chapters
     * even when the manga uses mature content.
     */

    const chapters = await getChapters(chapter.mangaId, true);

    console.log("READER CHAPTER COUNT:", chapters.length);

    /*
     * =====================================================
     * FIND CURRENT CHAPTER
     * =====================================================
     */

    const currentChapterExists = chapters.some(
      (item) => item.id === chapter.id,
    );

    /*
     * This is an additional safety measure.
     *
     * If MangaDex somehow excluded the current
     * chapter from the feed, add the current
     * chapter manually before finding neighbors.
     */

    const navigationChapters = currentChapterExists
      ? chapters
      : sortChaptersDescending([...chapters, chapter]);

    /*
     * =====================================================
     * FIND PREVIOUS / NEXT
     * =====================================================
     */

    const { previousChapter, nextChapter } = findNeighboringChapters(
      navigationChapters,
      chapter,
    );

    /*
     * =====================================================
     * GET PAGES
     * =====================================================
     */

    const pages = await getChapterPages(chapterId);

    console.log("READER FINAL NAVIGATION:", {
      current: chapter.chapter,

      previous: previousChapter?.chapter ?? null,

      next: nextChapter?.chapter ?? null,
    });

    console.log("=================================");

    return {
      chapter,

      manga,

      chapters,

      pages,

      previousChapter,

      nextChapter,
    };
  } catch (error) {
    console.error("Failed to create reader context:", error);

    return null;
  }
}
