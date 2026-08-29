"use client";

import Link from "next/link";
import { Manga } from "@/types/manga";

interface MangaCardProps {
  manga: Manga;
}

export default function MangaCard({ manga }: MangaCardProps) {
  return (
    <Link href={`/manga/${manga.id}`} className="manga-card">
      <div className="manga-cover">
        {manga.cover ? (
          <img src={manga.cover} alt={manga.title} />
        ) : (
          <div className="cover-placeholder">NicoMori</div>
        )}

        {manga.contentRating === "pornographic" ||
        manga.contentRating === "erotica" ? (
          <span className="mature-badge">18+</span>
        ) : null}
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
