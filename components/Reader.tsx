"use client";

import { saveReadingHistory, saveReadingProgress } from "@/lib/userLibrary";

import Link from "next/link";

import { useEffect, useRef, useState } from "react";

import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  List,
} from "lucide-react";

import { supabase } from "@/lib/supabase";

import { Chapter, Manga, ReadingProgress } from "@/types/manga";

interface ReaderProps {
  pages: string[];
  chapter: Chapter;
  manga: Manga;
  chapters: Chapter[];
  previousChapter: Chapter | null;
  nextChapter: Chapter | null;
}

const HISTORY_KEY = "nicomori-reading-history";

export default function Reader({
  pages,
  chapter,
  manga,
  chapters,
  previousChapter,
  nextChapter,
}: ReaderProps) {
  const [currentPage, setCurrentPage] = useState(0);

  const [ready, setReady] = useState(false);

  const [showControls, setShowControls] = useState(true);

  const [userId, setUserId] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);

  const saveTimeout = useRef<NodeJS.Timeout | null>(null);

  const progressKey = `nicomori-progress-${chapter.id}`;

  /* =========================================================
     GET CURRENT USER
  ========================================================= */

  useEffect(() => {
    let mounted = true;

    async function loadUser() {
      try {
        const { data, error } = await supabase.auth.getUser();

        if (!mounted) {
          return;
        }

        if (error) {
          console.warn("Failed to get current user:", error.message);

          setUserId(null);

          return;
        }

        setUserId(data.user?.id ?? null);
      } catch (error) {
        console.warn("Failed to load current user:", error);

        if (mounted) {
          setUserId(null);
        }
      }
    }

    loadUser();

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (mounted) {
          setUserId(session?.user?.id ?? null);
        }
      },
    );

    return () => {
      mounted = false;

      authListener.subscription.unsubscribe();
    };
  }, []);

  /* =========================================================
     LOAD SAVED PROGRESS
  ========================================================= */

  useEffect(() => {
    let mounted = true;

    async function loadProgress() {
      let localPage: number | null = null;

      try {
        const saved = localStorage.getItem(progressKey);

        if (saved !== null) {
          const page = Number(saved);

          if (Number.isFinite(page) && page >= 0 && page < pages.length) {
            localPage = page;
          }
        }
      } catch (error) {
        console.warn("Failed to load local progress:", error);
      }

      if (!userId) {
        if (mounted && localPage !== null) {
          setCurrentPage(localPage);
        }

        if (mounted) {
          setReady(true);
        }

        return;
      }

      try {
        const { data, error } = await supabase
          .from("reading_progress")
          .select("page_number, completed, updated_at")
          .eq("user_id", userId)
          .eq("manga_id", manga.id)
          .eq("chapter_id", chapter.id)
          .maybeSingle();

        if (error) {
          console.warn("Could not load Supabase progress:", error.message);

          if (mounted && localPage !== null) {
            setCurrentPage(localPage);
          }
        } else if (data) {
          const databasePage = Number(data.page_number) - 1;

          if (
            Number.isFinite(databasePage) &&
            databasePage >= 0 &&
            databasePage < pages.length
          ) {
            if (mounted) {
              setCurrentPage(databasePage);
            }
          }
        } else if (mounted && localPage !== null) {
          setCurrentPage(localPage);
        }
      } catch (error) {
        console.warn("Could not load reading progress:", error);

        if (mounted && localPage !== null) {
          setCurrentPage(localPage);
        }
      }

      if (mounted) {
        setReady(true);
      }
    }

    if (pages.length > 0) {
      loadProgress();
    } else {
      setReady(true);
    }

    return () => {
      mounted = false;
    };
  }, [chapter.id, manga.id, pages.length, progressKey, userId]);

  /* =========================================================
     SAVE PROGRESS
  ========================================================= */

  useEffect(() => {
    if (!ready || !pages.length) {
      return;
    }

    const completed = currentPage >= pages.length - 1;

    const progress: ReadingProgress = {
      mangaId: manga.id,

      mangaTitle: manga.title,

      chapterId: chapter.id,

      chapterNumber: chapter.chapter,

      chapterTitle: chapter.title,

      page: currentPage,

      totalPages: pages.length,

      completed,

      updatedAt: Date.now(),
    };

    try {
      localStorage.setItem(progressKey, String(currentPage));

      saveToHistory(progress);
    } catch (error) {
      console.warn("Failed to save local progress:", error);
    }

    if (!userId) {
      return;
    }

    if (saveTimeout.current) {
      clearTimeout(saveTimeout.current);
    }

    saveTimeout.current = setTimeout(() => {
      saveProgressToSupabase(completed);
    }, 700);

    return () => {
      if (saveTimeout.current) {
        clearTimeout(saveTimeout.current);
      }
    };
  }, [
    currentPage,
    ready,
    pages.length,
    manga.id,
    manga.title,
    manga.cover,
    chapter.id,
    chapter.chapter,
    chapter.title,
    progressKey,
    userId,
  ]);

  /* =========================================================
     SAVE PROGRESS TO SUPABASE
  ========================================================= */

  async function saveProgressToSupabase(completed: boolean) {
    if (!userId) {
      return;
    }

    setSaving(true);

    try {
      const { error } = await supabase.from("reading_progress").upsert(
        {
          user_id: userId,

          manga_id: manga.id,

          manga_title: manga.title,

          manga_cover: manga.cover || null,

          chapter_id: chapter.id,

          chapter_number: chapter.chapter ?? null,

          chapter_title: chapter.title ?? null,

          page_number: currentPage + 1,

          total_pages: pages.length,

          completed,

          last_read_at: new Date().toISOString(),

          updated_at: new Date().toISOString(),
        },
        {
          onConflict: "user_id,manga_id,chapter_id",
        },
      );

      if (error) {
        console.warn("Could not save reading progress:", error.message);
      }
    } catch (error) {
      console.warn("Could not save reading progress:", error);
    } finally {
      setSaving(false);
    }
  }

  /* =========================================================
     SAVE HISTORY
  ========================================================= */

  async function saveToHistory(progress: ReadingProgress) {
    try {
      const stored = localStorage.getItem(HISTORY_KEY);

      const history: ReadingProgress[] = stored ? JSON.parse(stored) : [];

      const filtered = history.filter(
        (item) => item.chapterId !== progress.chapterId,
      );

      filtered.unshift(progress);

      localStorage.setItem(HISTORY_KEY, JSON.stringify(filtered.slice(0, 100)));

      try {
        await saveReadingHistory({
          manga_id: progress.mangaId,

          manga_title: progress.mangaTitle,

          manga_cover: manga.cover || null,

          chapter_id: progress.chapterId,

          chapter_number: progress.chapterNumber,

          chapter_title: progress.chapterTitle,

          completed: progress.completed,
        });
      } catch (error) {
        console.warn("Could not save reading history:", error);
      }

      try {
        await saveReadingProgress({
          manga_id: progress.mangaId,

          manga_title: progress.mangaTitle,

          manga_cover: manga.cover || null,

          chapter_id: progress.chapterId,

          chapter_number: progress.chapterNumber,

          chapter_title: progress.chapterTitle,

          current_page: progress.page,

          total_pages: progress.totalPages,

          completed: progress.completed,
        });
      } catch (error) {
        console.warn("Could not save progress record:", error);
      }
    } catch (error) {
      console.warn("Failed to save local reading history:", error);
    }
  }

  /* =========================================================
     TRACK CURRENT PAGE
  ========================================================= */

  useEffect(() => {
    if (!pages.length) {
      return;
    }

    const images = Array.from(
      document.querySelectorAll<HTMLImageElement>(".reader-image"),
    );

    if (!images.length) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        let mostVisibleIndex = currentPage;

        let highestVisibility = 0;

        entries.forEach((entry) => {
          if (!entry.isIntersecting) {
            return;
          }

          const index = Number((entry.target as HTMLElement).dataset.pageIndex);

          if (entry.intersectionRatio > highestVisibility) {
            highestVisibility = entry.intersectionRatio;

            mostVisibleIndex = index;
          }
        });

        if (mostVisibleIndex !== currentPage) {
          setCurrentPage(mostVisibleIndex);
        }
      },
      {
        threshold: [0.25, 0.5, 0.75, 1],
      },
    );

    images.forEach((image) => observer.observe(image));

    return () => {
      observer.disconnect();
    };
  }, [pages.length, currentPage]);

  /* =========================================================
     KEYBOARD NAVIGATION
  ========================================================= */

  useEffect(() => {
    function handleKeyboard(event: KeyboardEvent) {
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      if (event.key === "Escape") {
        setShowControls((visible) => !visible);

        return;
      }

      if (event.key === "ArrowLeft" && previousChapter) {
        window.location.href = `/read/${previousChapter.id}`;

        return;
      }

      if (event.key === "ArrowRight" && nextChapter) {
        window.location.href = `/read/${nextChapter.id}`;

        return;
      }
    }

    window.addEventListener("keydown", handleKeyboard);

    return () => {
      window.removeEventListener("keydown", handleKeyboard);
    };
  }, [previousChapter, nextChapter]);

  /* =========================================================
     EMPTY READER
  ========================================================= */

  if (!pages.length) {
    return (
      <main className="reader-error">
        <h1>Chapter unavailable</h1>

        <p>No readable pages are currently available.</p>

        <Link href={`/manga/${manga.id}`} className="primary-button">
          <ArrowLeft size={18} />
          Back to Manga
        </Link>
      </main>
    );
  }

  /* =========================================================
     CHAPTER NAME
  ========================================================= */

  const chapterName = chapter.chapter
    ? `Chapter ${chapter.chapter}`
    : chapter.title || "Chapter";

  /* =========================================================
     PREVIOUS CHAPTER NAME
  ========================================================= */

  const previousChapterName = previousChapter
    ? previousChapter.chapter
      ? `Chapter ${previousChapter.chapter}`
      : previousChapter.title || "Previous Chapter"
    : "Chapter Selection";

  /* =========================================================
     NEXT CHAPTER NAME
  ========================================================= */

  const nextChapterName = nextChapter
    ? nextChapter.chapter
      ? `Chapter ${nextChapter.chapter}`
      : nextChapter.title || "Next Chapter"
    : "Chapter Selection";

  /* =========================================================
     PREVIOUS BUTTON
  ========================================================= */

  const PreviousButton = () => {
    if (!previousChapter) {
      return (
        <Link
          href={`/manga/${manga.id}`}
          className="reader-button chapter-button reader-previous-button">
          <ChevronLeft size={20} />

          <span>{previousChapterName}</span>
        </Link>
      );
    }

    return (
      <Link
        href={`/read/${previousChapter.id}`}
        className="reader-button chapter-button reader-previous-button">
        <ChevronLeft size={20} />

        <span>{previousChapterName}</span>
      </Link>
    );
  };

  /* =========================================================
     NEXT BUTTON
  ========================================================= */

  const NextButton = () => {
    if (!nextChapter) {
      return (
        <Link
          href={`/manga/${manga.id}`}
          className="reader-button chapter-button reader-next-button">
          <span>{nextChapterName}</span>

          <ChevronRight size={20} />
        </Link>
      );
    }

    return (
      <Link
        href={`/read/${nextChapter.id}`}
        className="reader-button chapter-button reader-next-button">
        <span>{nextChapterName}</span>

        <ChevronRight size={20} />
      </Link>
    );
  };

  /* =========================================================
     CENTER CHAPTER
  ========================================================= */

  const ChapterCenter = () => (
    <div className="reader-chapter-center">
      <div className="reader-current-chapter">
        <BookOpen size={18} />

        <span>{chapterName}</span>
      </div>

      <Link href={`/manga/${manga.id}`} className="reader-chapter-selection">
        <List size={17} />

        <span>Chapter Selection</span>
      </Link>
    </div>
  );

  /* =========================================================
     CHAPTER NAVIGATION
  ========================================================= */

  const ChapterNavigation = () => (
    <div className="reader-chapter-navigation">
      <div className="reader-navigation-left">
        <PreviousButton />
      </div>

      <div className="reader-navigation-center">
        <ChapterCenter />
      </div>

      <div className="reader-navigation-right">
        <NextButton />
      </div>
    </div>
  );

  /* =========================================================
     READER
  ========================================================= */

  return (
    <main className="reader-page">
      {showControls && (
        <>
          <div className="reader-topbar">
            <Link href={`/manga/${manga.id}`} className="reader-back">
              <ArrowLeft size={18} />

              <span>{manga.title}</span>
            </Link>

            <ChapterNavigation />
          </div>

          <div className="reader-subbar">
            <span>
              {chapter.title && chapter.title !== chapterName
                ? chapter.title
                : chapterName}
            </span>

            {userId && (
              <span className="reader-save-status">
                {saving ? "Saving..." : "Progress saved"}
              </span>
            )}
          </div>
        </>
      )}

      <div
        className="reader-image-container"
        onClick={() => setShowControls((visible) => !visible)}>
        {pages.map((page, index) => (
          <img
            key={`${chapter.id}-${index}`}
            src={page}
            alt={`Page ${index + 1}`}
            data-page-index={index}
            className="reader-image"
            loading={index === 0 ? "eager" : "lazy"}
          />
        ))}
      </div>

      {showControls && (
        <div className="reader-bottom">
          <ChapterNavigation />
        </div>
      )}
    </main>
  );
}
