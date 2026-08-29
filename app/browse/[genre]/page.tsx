"use client";
import { Manga } from "@/types/manga";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
} from "lucide-react";

import MangaCard from "@/components/MangaCard";
import { getMaturePreference } from "@/lib/userLibrary";

interface BrowseResponse {
  genre: string;
  manga: Manga[];
  total: number;
  limit: number;
  offset: number;
  hasNext: boolean;
  mature: boolean;
}

const PAGE_SIZE = 70;

export default function GenreBrowsePage() {
  const params = useMemo(() => {
    return null;
  }, []);

  const [genre, setGenre] = useState("");

  const [manga, setManga] = useState<Manga[]>([]);

  const [loading, setLoading] = useState(true);

  const [mature, setMature] = useState(false);

  const [total, setTotal] = useState(0);

  const [page, setPage] = useState(1);

  const [hasNext, setHasNext] = useState(false);

  /*
   * Get the route parameter directly from
   * the browser URL.
   *
   * We intentionally decode it ourselves because
   * 18+ / Mature may arrive encoded multiple times.
   */
  useEffect(() => {
    const pathParts = window.location.pathname.split("/");

    const rawGenre = pathParts[pathParts.length - 1] || "";

    let decodedGenre = rawGenre;

    try {
      decodedGenre = decodeURIComponent(rawGenre);
    } catch {
      decodedGenre = rawGenre;
    }

    /*
     * Handle cases where the value was encoded
     * more than once.
     */
    try {
      if (decodedGenre.includes("%")) {
        decodedGenre = decodeURIComponent(decodedGenre);
      }
    } catch {
      // Keep the first decoded value.
    }

    setGenre(decodedGenre);
  }, []);

  async function loadGenre(
    selectedPage: number,
    matureEnabled: boolean,
    selectedGenre: string,
  ) {
    if (!selectedGenre) {
      return;
    }

    setLoading(true);

    try {
      const offset = (selectedPage - 1) * PAGE_SIZE;

      const searchParams = new URLSearchParams();

      searchParams.set("genre", selectedGenre);

      searchParams.set("limit", String(PAGE_SIZE));

      searchParams.set("offset", String(offset));

      if (matureEnabled) {
        searchParams.set("mature", "1");
      }

      const response = await fetch(
        `/api/browse/genre?${searchParams.toString()}`,
        {
          cache: "no-store",
        },
      );

      if (!response.ok) {
        throw new Error(`Genre request failed: ${response.status}`);
      }

      const data: BrowseResponse = await response.json();

      setManga(Array.isArray(data.manga) ? data.manga : []);

      setTotal(typeof data.total === "number" ? data.total : 0);

      setHasNext(Boolean(data.hasNext));
    } catch (error) {
      console.error("Genre browse failed:", error);

      setManga([]);
      setTotal(0);
      setHasNext(false);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!genre) {
      return;
    }

    async function initialize() {
      try {
        const preference = await getMaturePreference();

        setMature(preference);
        setPage(1);

        await loadGenre(1, preference, genre);
      } catch (error) {
        console.error("Failed to initialize genre:", error);

        setLoading(false);
      }
    }

    initialize();
  }, [genre]);

  function goToPage(nextPage: number) {
    if (nextPage < 1) {
      return;
    }

    if (nextPage > page && !hasNext) {
      return;
    }

    setPage(nextPage);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });

    loadGenre(nextPage, mature, genre);
  }

  const totalPages = total > 0 ? Math.ceil(total / PAGE_SIZE) : 1;

  const pageNumbers: number[] = [];

  let startPage = Math.max(1, page - 2);

  let endPage = Math.min(totalPages, startPage + 4);

  if (endPage - startPage < 4) {
    startPage = Math.max(1, endPage - 4);
  }

  for (let current = startPage; current <= endPage; current++) {
    pageNumbers.push(current);
  }

  if (!genre) {
    return (
      <main className="browse-page">
        <div className="browse-loading">
          <div className="browse-loading-spinner" />

          <p>Opening the forest...</p>
        </div>
      </main>
    );
  }

  return (
    <main className="browse-page">
      <section className="browse-hero">
        <div>
          <Link href="/browse" className="back-link">
            <ArrowLeft size={18} />
            Back to Browse
          </Link>

          <p className="eyebrow">NICOMORI LIBRARY</p>

          <h1>{genre}</h1>

          <p>
            Browse the latest manga and manhwa available in the {genre}{" "}
            category.
          </p>
        </div>

        <div className="browse-hero-icon">
          <ShieldCheck size={70} />
        </div>
      </section>

      <section className="browse-notice">
        <ShieldCheck size={19} />

        <div>
          <strong>
            {mature ? "18+ content enabled" : "Standard content mode"}
          </strong>

          <p>
            {mature
              ? "Mature titles are included in Browse."
              : "Enable 18+ in your Profile to include mature titles."}
          </p>
        </div>
      </section>

      <section className="content-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">
              {total > 0 ? `${total.toLocaleString()} STORIES` : "STORIES"}
            </p>

            <h2>{genre}</h2>
          </div>

          {!loading && manga.length > 0 && (
            <span className="chapter-count">
              Page {page}
              {totalPages > 1 ? ` of ${totalPages}` : ""}
            </span>
          )}
        </div>

        {loading ? (
          <div className="browse-loading">
            <div className="browse-loading-spinner" />

            <p>Exploring the {genre} forest...</p>
          </div>
        ) : manga.length > 0 ? (
          <>
            <div className="manga-grid">
              {manga.map((item) => (
                <MangaCard key={item.id} manga={item} />
              ))}
            </div>

            {totalPages > 1 && (
              <div className="genre-pagination">
                <button
                  type="button"
                  className="pagination-button"
                  disabled={page === 1 || loading}
                  onClick={() => goToPage(page - 1)}>
                  <ChevronLeft size={18} />
                  Previous
                </button>

                <div className="pagination-pages">
                  {pageNumbers.map((pageNumber) => (
                    <button
                      key={pageNumber}
                      type="button"
                      className={`pagination-page ${
                        pageNumber === page ? "pagination-page-active" : ""
                      }`}
                      disabled={loading}
                      onClick={() => goToPage(pageNumber)}>
                      {pageNumber}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  className="pagination-button"
                  disabled={!hasNext || loading}
                  onClick={() => goToPage(page + 1)}>
                  Next
                  <ChevronRight size={18} />
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="browse-empty">
            <h2>No stories found</h2>

            <p>MangaDex didn't return any stories for this category.</p>
          </div>
        )}
      </section>
    </main>
  );
}
