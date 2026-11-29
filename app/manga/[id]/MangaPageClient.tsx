"use client";

import { proxiedImage } from "@/lib/images";
import Link from "next/link";
import { ArrowLeft, BookOpen, Clock } from "lucide-react";
import { useEffect, useState } from "react";

import FavoriteButton from "@/components/FavoriteButton";

import { Chapter, Manga, ReadingProgress } from "@/types/manga";

interface MangaPageClientProps {
  manga: Manga | null;
  chapters: Chapter[];
}

const HISTORY_KEY = "nicomori-reading-history";

export default function MangaPageClient({
  manga,
  chapters,
}: MangaPageClientProps) {
  const [progress, setProgress] = useState<ReadingProgress[]>([]);

  /*
   * =========================================================
   * LOAD LOCAL READING HISTORY
   * =========================================================
   */

  useEffect(() => {
    try {
      const stored = localStorage.getItem(HISTORY_KEY);

      if (!stored) {
        return;
      }

      const parsed = JSON.parse(stored);

      if (Array.isArray(parsed)) {
        setProgress(parsed);
      }
    } catch (error) {
      console.error("Failed to read reading history:", error);
    }
  }, []);

  /*
   * =========================================================
   * MANGA NOT FOUND
   * =========================================================
   */

  if (!manga) {
    return (
      <main className="manga-page">
        <div className="empty-state">
          <p>Manga not found.</p>

          <Link href="/" className="primary-button">
            <ArrowLeft size={18} />
            Back
          </Link>
        </div>
      </main>
    );
  }

  /*
   * =========================================================
   * READING PROGRESS
   * =========================================================
   */

  function getProgress(chapterId: string) {
    return progress.find((item) => item.chapterId === chapterId);
  }

  /*
   * =========================================================
   * PAGE
   * =========================================================
   */

  return (
    <main className="manga-page">
      <Link href="/" className="back-link">
        <ArrowLeft size={18} />
        Back to NicoMori
      </Link>

      <section className="manga-header">
        <div className="large-cover">
          {manga.cover ? (
            <img
              src={proxiedImage(manga.cover)}
              referrerPolicy="no-referrer"
              alt={manga.title}
              onError={(event) => {
                console.error("MangaDex cover failed to load:", {
                  mangaId: manga.id,
                  title: manga.title,
                  cover: manga.cover,
                });
              }}
            />
          ) : (
            <div className="cover-placeholder">NicoMori</div>
          )}
        </div>

        <div className="manga-details">
          <p className="eyebrow">
            {manga.contentRating === "pornographic" ||
            manga.contentRating === "erotica"
              ? "MATURE"
              : "MANHWA"}
          </p>

          <h1>{manga.title}</h1>

          <div className="genre-list">
            {manga.genres.map((genre) => (
              <span key={genre}>{genre}</span>
            ))}
          </div>

          <p className="description">{manga.description}</p>

          <div className="manga-meta">
            <span>
              Status: <strong>{manga.status || "Unknown"}</strong>
            </span>

            {manga.year && (
              <span>
                Year: <strong>{manga.year}</strong>
              </span>
            )}
          </div>
        </div>

        <FavoriteButton manga={manga} />
      </section>

      <section className="chapters-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">KEEP READING</p>

            <h2>Chapters</h2>
          </div>

          <span className="chapter-count">{chapters.length} chapters</span>
        </div>

        {chapters.length === 0 ? (
          <div className="empty-state">
            <p>No chapters are currently available.</p>

            <p>
              If this is mature content, make sure 18+ content is enabled in
              your profile.
            </p>
          </div>
        ) : (
          <div className="chapter-list">
            {chapters.map((chapter) => {
              const saved = getProgress(chapter.id);

              const completed = saved?.completed;

              const percentage =
                saved && saved.totalPages
                  ? Math.round(((saved.page + 1) / saved.totalPages) * 100)
                  : 0;

              return (
                <Link
                  href={`/read/${chapter.id}`}
                  key={chapter.id}
                  className="chapter-item">
                  <div className="chapter-icon">
                    {completed ? (
                      <span className="completed-check">✓</span>
                    ) : (
                      <BookOpen size={18} />
                    )}
                  </div>

                  <div>
                    <strong>
                      {chapter.chapter
                        ? `Chapter ${chapter.chapter}`
                        : chapter.title}
                    </strong>

                    <span>
                      {chapter.title !== `Chapter ${chapter.chapter}` &&
                        chapter.title}
                    </span>

                    {saved && !completed && (
                      <div className="chapter-progress">
                        <span>{percentage}% read</span>

                        <div>
                          <i
                            style={{
                              width: `${percentage}%`,
                            }}
                          />
                        </div>
                      </div>
                    )}

                    {completed && (
                      <span className="chapter-completed">Completed</span>
                    )}
                  </div>

                  <div className="chapter-date">
                    <Clock size={14} />

                    {new Date(chapter.publishedAt).toLocaleDateString()}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
