"use client";

import { proxiedImage } from "@/lib/images";
import Link from "next/link";
import { Manga } from "@/types/manga";

interface MangaCardProps {
  manga: Manga;
}

export default function MangaCard({ manga }: MangaCardProps) {
  const isMature =
    manga.contentRating === "pornographic" || manga.contentRating === "erotica";

  return (
    <Link href={`/manga/${manga.id}`} className="manga-card">
      <div className="manga-cover">
        {manga.cover ? (
          <img
            src={proxiedImage(manga.cover)}
            referrerPolicy="no-referrer"
            alt={manga.title}
            loading="lazy"
            onError={(event) => {
              console.error("MangaDex cover failed to load:", {
                title: manga.title,
                mangaId: manga.id,
                cover: manga.cover,
              });

              event.currentTarget.style.display = "none";
            }}
          />
        ) : (
          <div className="cover-placeholder">NicoMori</div>
        )}

        {isMature && <span className="mature-badge">18+</span>}
      </div>

      <div className="manga-card-info">
        <h3>{manga.title}</h3>

        <p>
          {manga.status
            ? manga.status.replace(/^./, (char) => char.toUpperCase())
            : "Unknown"}
        </p>
      </div>
    </Link>
  );
}
