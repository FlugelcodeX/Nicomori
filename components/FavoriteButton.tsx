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

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const user = await getCurrentUser();

        if (!active) {
          return;
        }

        if (!user) {
          setSignedIn(false);
          setFavorite(false);
          setLoading(false);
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
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [manga.id]);

  async function toggleFavorite() {
    if (loading) {
      return;
    }

    if (!signedIn) {
      alert("Please sign in to use favorites.");

      return;
    }

    setLoading(true);

    try {
      if (favorite) {
        /*
         * REMOVE
         */
        const result = await removeFavorite(manga.id);

        if (result?.error) {
          throw result.error;
        }

        setFavorite(false);
      } else {
        /*
         * ADD
         */
        const result = await addFavorite(manga);

        if (result?.error) {
          throw result.error;
        }

        setFavorite(true);
      }
    } catch (error) {
      console.error("Favorite error:", error);

      alert("Could not update favorite. Please try again.");
    } finally {
      setLoading(false);
    }
  }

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
      className={`favorite-button ${favorite ? "favorite-active" : ""} ${
        loading ? "favorite-loading" : ""
      }`}>
      <Heart size={20} fill={favorite ? "currentColor" : "none"} />

      {loading ? "Loading..." : favorite ? "Favorited" : "Favorite"}
    </button>
  );
}
