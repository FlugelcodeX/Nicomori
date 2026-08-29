"use client";

import { useEffect, useState } from "react";

import MangaCard from "@/components/MangaCard";
import SearchBar from "@/components/SearchBar";
import ContinueReading from "@/components/ContinueReading";

import { Manga } from "@/types/manga";

export default function Home() {
  const [manga, setManga] = useState<Manga[]>([]);
  const [loading, setLoading] = useState(true);

  async function loadManga() {
    setLoading(true);

    try {
      const response = await fetch("/api/search/latest", {
        cache: "no-store",
      });

      if (!response.ok) {
        setManga([]);
        return;
      }

      const data = await response.json();

      setManga(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Failed to load latest manga:", error);
      setManga([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadManga();
  }, []);

  return (
    <main>
      {/* =====================================================
          HERO
      ====================================================== */}
      <section className="hero">
        <div className="hero-content">
          <p className="eyebrow">WELCOME TO NICOMORI</p>

          <h1>
            A little forest
            <br />
            <span>for your stories.</span>
          </h1>

          <p className="hero-description">
            Discover, read, and keep track of your favorite manga and manhwa.
          </p>

          <a href="#search" className="primary-button">
            Explore Stories
          </a>
        </div>

        <div className="hero-orb">
          <div className="moon">☾</div>

          <div className="spark spark-1">✦</div>
          <div className="spark spark-2">✧</div>
          <div className="spark spark-3">✦</div>
        </div>
      </section>

      {/* =====================================================
          SEARCH
      ====================================================== */}
      <SearchBar />

      {/* =====================================================
          CONTINUE READING
      ====================================================== */}
      <ContinueReading />

      {/* =====================================================
          LATEST UPDATES
      ====================================================== */}
      <section id="latest" className="content-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">FRESH FROM THE FOREST</p>

            <h2>Latest Updates</h2>
          </div>

          <span className="chapter-count">{manga.length} stories</span>
        </div>

        {loading ? (
          <div className="empty-state">
            <p>Looking through the forest...</p>
          </div>
        ) : manga.length > 0 ? (
          <div className="manga-grid">
            {manga.map((item) => (
              <MangaCard key={item.id} manga={item} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <p>No stories found.</p>
          </div>
        )}
      </section>
    </main>
  );
}
