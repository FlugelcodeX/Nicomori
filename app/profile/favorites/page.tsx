"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Heart } from "lucide-react";

import MangaCard from "@/components/MangaCard";
import { getFavorites, FavoriteManga } from "@/lib/userLibrary";
import { Manga } from "@/types/manga";

export default function FavoritesPage() {
  const [items, setItems] = useState<FavoriteManga[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const result = await getFavorites();

        setItems(result);
      } catch (error) {
        console.error("Failed to load favorites:", error);
        setItems([]);
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  /*
   * Convert the saved favorite data into the Manga
   * format expected by MangaCard.
   */
  function favoriteToManga(item: FavoriteManga): Manga {
    return {
      id: item.manga_id,
      title: item.manga_title,
      description: "",
      cover: item.manga_cover || "",
      status: "",
      year: null,
      contentRating: "safe",
      genres: [],
    };
  }

  return (
    <main className="profile-page">
      <Link href="/" className="back-link">
        <ArrowLeft size={18} />
        Back to NicoMori
      </Link>

      <section className="profile-header">
        <p className="eyebrow">YOUR COLLECTION</p>

        <h1>Favorites</h1>

        <p>Your saved manga and manhwa, all in one place.</p>
      </section>

      {loading ? (
        <div className="empty-state">
          <p>Loading your collection...</p>
        </div>
      ) : items.length === 0 ? (
        <div className="empty-state">
          <Heart size={30} />

          <h2>Your forest is empty.</h2>

          <p>You haven't added any manga or manhwa to your favorites yet.</p>

          <Link href="/browse" className="primary-button">
            Browse Stories
          </Link>
        </div>
      ) : (
        <>
          <div className="section-heading">
            <div>
              <p className="eyebrow">SAVED STORIES</p>

              <h2>
                {items.length} {items.length === 1 ? "Favorite" : "Favorites"}
              </h2>
            </div>
          </div>

          <div className="manga-grid">
            {items.map((item) => {
              const manga = favoriteToManga(item);

              return <MangaCard key={item.manga_id} manga={manga} />;
            })}
          </div>
        </>
      )}
    </main>
  );
}
