import { getChapters, getManga } from "@/lib/mangadex";
import MangaPageClient from "./MangaPageClient";
import { getMaturePreference } from "@/lib/userLibrary";
interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function MangaPage({ params }: PageProps) {
  const { id } = await params;

  /*
   * =========================================================
   * LOAD MANGA ON THE SERVER
   * =========================================================
   *
   * MangaDex is contacted by the Next.js server.
   * This works correctly on Vercel and avoids depending
   * on the browser to contact MangaDex directly.
   */

  const manga = await getManga(id);

  /*
   * If MangaDex could not find the manga,
   * let the client component display the fallback.
   */

  if (!manga) {
    return <MangaPageClient manga={null} chapters={[]} />;
  }

  /*
   * =========================================================
   * LOAD CHAPTERS
   * =========================================================
   *
   * Load all content ratings here so that the manga page
   * and reader navigation can access mature chapters when
   * necessary.
   *
   * The mature-content preference is handled separately
   * by the client-side user settings.
   */

  const chapters = await getChapters(id, true);

  return <MangaPageClient manga={manga} chapters={chapters} />;
}
