"use client";

import { proxiedImage } from "@/lib/images";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronRight } from "lucide-react";

import { getContinueReading, SavedProgress } from "@/lib/userLibrary";

interface ContinueItem extends SavedProgress {
  coverUrl?: string | null;
}

export default function ContinueReading() {
  const [items, setItems] = useState<ContinueItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const result = await getContinueReading();

        const withCovers = await Promise.all(
          result.map(async (item) => {
            // Use the saved cover first.
            if (item.manga_cover) {
              return {
                ...item,
                coverUrl: item.manga_cover,
              };
            }

            // If the old record has no cover,
            // get it directly from MangaDex.
            try {
              const response = await fetch(
                `https://api.mangadex.org/manga/${item.manga_id}?includes[]=cover_art`,
                {
                  cache: "no-store",
                },
              );

              if (!response.ok) {
                return {
                  ...item,
                  coverUrl: null,
                };
              }

              const data = await response.json();

              const manga = data?.data;

              const coverRelationship = manga?.relationships?.find(
                (relationship: any) => relationship.type === "cover_art",
              );

              const fileName = coverRelationship?.attributes?.fileName;

              if (!fileName) {
                return {
                  ...item,
                  coverUrl: null,
                };
              }

              const coverUrl =
                `https://uploads.mangadex.org/covers/` +
                `${item.manga_id}/${fileName}`;

              return {
                ...item,
                coverUrl,
              };
            } catch (error) {
              console.error(
                `Failed to load cover for ${item.manga_title}:`,
                error,
              );

              return {
                ...item,
                coverUrl: null,
              };
            }
          }),
        );

        setItems(withCovers);
      } catch (error) {
        console.error("Continue Reading failed:", error);
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  if (loading || items.length === 0) {
    return null;
  }

  return (
    <section className="continue-reading-section">
      <div className="section-heading">
        <div>
          <p className="eyebrow">YOUR FOREST</p>

          <h2>Continue Reading</h2>
        </div>
      </div>

      <div className="continue-reading-grid">
        {items.map((item) => {
          const percentage =
            item.total_pages > 0
              ? Math.round(((item.current_page + 1) / item.total_pages) * 100)
              : 0;

          return (
            <Link
              href={`/read/${item.chapter_id}`}
              key={item.chapter_id}
              className="continue-reading-card">
              <div className="continue-cover">
                {item.coverUrl ? (
                  <img
                    src={proxiedImage(item.coverUrl)}
                    referrerPolicy="no-referrer"
                    alt={item.manga_title}
                    loading="lazy"
                  />
                ) : (
                  <div className="continue-cover-fallback">
                    <span>📖</span>
                  </div>
                )}
              </div>

              <div className="continue-info">
                <h3>{item.manga_title}</h3>

                <p>
                  {item.chapter_number
                    ? `Chapter ${item.chapter_number}`
                    : item.chapter_title || "Chapter"}
                </p>

                <div className="continue-progress">
                  <div>
                    <span
                      style={{
                        width: `${percentage}%`,
                      }}
                    />
                  </div>

                  <small>{percentage}%</small>
                </div>
              </div>

              <ChevronRight size={20} className="continue-arrow" />
            </Link>
          );
        })}
      </div>
    </section>
  );
}
