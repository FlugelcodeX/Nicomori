"use client";

import { Heart } from "lucide-react";
import { useEffect, useState } from "react";

import {
  addFavorite,
  getCurrentUser,
  isFavorite,
  removeFavorite,
} from "@/lib/userLibrary";

interface Props {
  manga: {
    id: string;
    title: string;
    cover?: string;
  };
}

export default function FavoriteButton({ manga }: Props) {
  const [favorite, setFavorite] = useState(false);
  const [loading, setLoading] = useState(true);
  const [signedIn, setSignedIn] = useState(false);

  /* =========================================================
     LOAD FAVORITE
  ========================================================= */

  useEffect(() => {
    let active = true;

    async function loadFavorite() {
      try {
        setLoading(true);

        const user = await getCurrentUser();

        if (!active) {
          return;
        }

        if (!user) {
          setSignedIn(false);
          setFavorite(false);
          return;
        }

        setSignedIn(true);

        const result = await isFavorite(manga.id);

        if (!active) {
          return;
        }

        setFavorite(result);
      } catch (error) {
        console.error("Failed to load favorite:", error);

        if (active) {
          setFavorite(false);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadFavorite();

    return () => {
      active = false;
    };
  }, [manga.id]);

  /* =========================================================
     TOGGLE FAVORITE
  ========================================================= */

  async function toggleFavorite() {
    if (loading) {
      return;
    }

    if (!signedIn) {
      alert("Please sign in to use favorites.");
      return;
    }

    /*
     * Immediately disable the button so double-clicking
     * cannot create multiple requests.
     */
    setLoading(true);

    try {
      if (favorite) {
        console.log("FAVORITE BUTTON: Removing", manga.id);

        const result = await removeFavorite(manga.id);

        if (result.error) {
          console.error("FAVORITE BUTTON: Remove failed:", result.error);

          throw result.error;
        }

        setFavorite(false);

        console.log("FAVORITE BUTTON: Removed successfully");
      } else {
        console.log("FAVORITE BUTTON: Adding", manga.id);

        const result = await addFavorite(manga);

        if (result.error) {
          console.error("FAVORITE BUTTON: Add failed:", result.error);

          throw result.error;
        }

        setFavorite(true);

        console.log("FAVORITE BUTTON: Added successfully");
      }
    } catch (error) {
      console.error("Favorite error:", error);

      alert("Could not update favorite. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  /* =========================================================
     RENDER
  ========================================================= */

  return (
    <button
      type="button"
      onClick={toggleFavorite}
      disabled={loading}
      aria-label={
        favorite
          ? `Remove ${manga.title} from favorites`
          : `Add ${manga.title} to favorites`
      }
      className={`favorite-button ${
        favorite ? "favorite-active" : ""
      } ${loading ? "favorite-loading" : ""}`}>
      <Heart size={20} fill={favorite ? "currentColor" : "none"} />

      {loading ? "Loading..." : favorite ? "Favorited" : "Favorite"}
    </button>
  );
}
