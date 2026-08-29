import { getChapters, getManga } from "@/lib/mangadex";
import MangaPageClient from "./MangaPageClient";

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
   * This is important for Vercel.
   *
   * MangaDex is contacted by the Next.js server instead of
   * the user's browser.
   */

  const manga = await getManga(id);

  /*
   * If MangaDex could not find the manga, let the client
   * component display the proper fallback.
   */

  if (!manga) {
    return <MangaPageClient manga={null} chapters={[]} />;
  }

  /*
   * =========================================================
   * LOAD CHAPTERS
   * =========================================================
   *
   * We currently load all chapters with mature content
   * enabled so the reader can correctly navigate chapters.
   *
   * The UI can still respect the user's mature preference
   * elsewhere if needed.
   */

  const includeMature = await getMaturePreference();
  const chapters = await getChapters(id, includeMature);

  return <MangaPageClient manga={manga} chapters={chapters} />;
}
