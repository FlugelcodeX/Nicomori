"use client";

import { proxiedImage } from "@/lib/images";
import Link from "next/link";
import { ChevronRight, Search } from "lucide-react";

interface Manga {
  id: string;
  title: string;
  cover: string;
  contentRating: string;
  genres: string[];
}

interface BrowseSection {
  name: string;
  manga: Manga[];
  mature?: boolean;
}

interface BrowseSectionsProps {
  sections: BrowseSection[];
}

export default function BrowseSections({ sections }: BrowseSectionsProps) {
  if (!sections.length) {
    return (
      <div className="browse-empty">
        <Search size={28} />

        <h2>No stories found</h2>

        <p>MangaDex didn't return any Browse results right now.</p>
      </div>
    );
  }

  return (
    <div className="browse-sections">
      {sections.map((section) => {
        if (!section.manga?.length) {
          return null;
        }

        const genreUrl = section.mature
          ? "/browse/18%2B%20%2F%20Mature"
          : `/browse/${encodeURIComponent(section.name)}`;

        return (
          <section
            key={section.name}
            className={`browse-row ${
              section.mature ? "browse-row-mature" : ""
            }`}>
            <div className="browse-row-header">
              <div>
                <p className="eyebrow">
                  {section.mature ? "ADULT CONTENT" : "EXPLORE"}
                </p>

                <h2>{section.name}</h2>
              </div>

              <Link href={genreUrl} className="browse-see-all">
                See all
                <ChevronRight size={17} />
              </Link>
            </div>

            <div className="browse-row-track">
              {section.manga.map((manga) => (
                <Link
                  key={manga.id}
                  href={`/manga/${manga.id}`}
                  className="browse-card">
                  <div className="browse-card-cover">
                    {manga.cover ? (
                      <img
                        src={proxiedImage(manga.cover)}
                        alt={manga.title}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="browse-cover-placeholder">NicoMori</div>
                    )}

                    {section.mature && (
                      <span className="mature-badge">18+</span>
                    )}
                  </div>

                  <div className="browse-card-info">
                    <h3>{manga.title}</h3>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
