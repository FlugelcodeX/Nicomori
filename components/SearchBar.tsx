"use client";

import { Search, X } from "lucide-react";
import { useEffect, useState } from "react";

import MangaCard from "./MangaCard";
import { Manga } from "@/types/manga";
import { getMaturePreference } from "@/lib/userLibrary";

export default function SearchBar() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Manga[]>([]);
  const [loading, setLoading] = useState(false);
  const [mature, setMature] = useState(false);

  /*
   * Load the saved 18+ preference once.
   *
   * This means the search doesn't reset the
   * preference every time the user searches.
   */
  useEffect(() => {
    async function loadPreference() {
      try {
        const preference = await getMaturePreference();

        setMature(preference);
      } catch (error) {
        console.error("Failed to load mature preference:", error);

        setMature(false);
      }
    }

    loadPreference();
  }, []);

  async function handleSearch() {
    const trimmedQuery = query.trim();

    if (!trimmedQuery) {
      setResults([]);
      return;
    }

    setLoading(true);

    try {
      const params = new URLSearchParams();

      params.set("q", trimmedQuery);

      /*
       * Send mature=1 only when the user's
       * saved Profile setting is enabled.
       */
      if (mature) {
        params.set("mature", "1");
      }

      const response = await fetch(`/api/search?${params.toString()}`, {
        method: "GET",
        cache: "no-store",
      });

      if (!response.ok) {
        const errorText = await response.text();

        console.error("Search request failed:", response.status, errorText);

        setResults([]);
        return;
      }

      const data = await response.json();

      if (!Array.isArray(data)) {
        console.error("Search returned invalid data:", data);

        setResults([]);
        return;
      }

      setResults(data as Manga[]);
    } catch (error) {
      console.error("Search failed:", error);

      setResults([]);
    } finally {
      setLoading(false);
    }
  }

  function clearSearch() {
    setQuery("");
    setResults([]);
  }

  return (
    <section id="search" className="search-section">
      <div className="search-box">
        <Search size={21} />

        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              handleSearch();
            }
          }}
          placeholder="Search manhwa, manga..."
          aria-label="Search manga and manhwa"
        />

        {query && (
          <button
            type="button"
            onClick={clearSearch}
            className="icon-button"
            aria-label="Clear search">
            <X size={18} />
          </button>
        )}

        <button
          type="button"
          className="search-button"
          onClick={handleSearch}
          disabled={loading}>
          {loading ? "Searching..." : "Search"}
        </button>
      </div>

      {mature && <p className="search-mature-status">18+ content enabled</p>}

      {loading && <p className="search-status">Searching the forest...</p>}

      {!loading && results.length > 0 && (
        <div className="search-results">
          {results.map((manga) => (
            <MangaCard key={manga.id} manga={manga} />
          ))}
        </div>
      )}

      {!loading && query.trim() && results.length === 0 && (
        <p className="search-status">No results found.</p>
      )}
    </section>
  );
}
