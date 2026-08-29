"use client";

import { Suspense, useEffect, useState } from "react";
import { BookOpen, ShieldCheck } from "lucide-react";

import BrowseSections from "@/components/BrowseSections";
import { getMaturePreference } from "@/lib/userLibrary";

interface Manga {
  id: string;
  title: string;
  description?: string;
  cover: string;
  contentRating: string;
  genres: string[];
  status?: string;
  year?: number;
}

interface BrowseSection {
  name: string;
  manga: Manga[];
  mature?: boolean;
}

function BrowseContent() {
  const [sections, setSections] = useState<BrowseSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [mature, setMature] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        /*
         * Load the saved 18+ preference.
         */
        let matureEnabled = false;

        try {
          matureEnabled = await getMaturePreference();
        } catch (error) {
          console.error("Failed to load mature preference:", error);
        }

        setMature(matureEnabled);

        /*
         * Ask our own API for the Browse rows.
         */
        const response = await fetch(
          `/api/browse${matureEnabled ? "?mature=1" : ""}`,
          {
            cache: "no-store",
          },
        );

        if (!response.ok) {
          throw new Error(`Browse request failed: ${response.status}`);
        }

        const data = await response.json();

        setSections(Array.isArray(data?.sections) ? data.sections : []);
      } catch (error) {
        console.error("Browse failed:", error);
        setSections([]);
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  return (
    <main className="browse-page">
      <section className="browse-hero">
        <div>
          <p className="eyebrow">THE NICOMORI LIBRARY</p>

          <h1>
            Browse
            <br />
            <span>your next story.</span>
          </h1>

          <p>
            Explore manga and manhwa by genre, from romance and fantasy to
            action and more.
          </p>
        </div>

        <div className="browse-hero-icon">
          <BookOpen size={70} />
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

      {loading ? (
        <div className="browse-loading">
          <div className="browse-loading-spinner" />

          <p>Exploring the forest...</p>
        </div>
      ) : (
        <BrowseSections sections={sections} />
      )}
    </main>
  );
}

export default function BrowsePage() {
  return (
    <Suspense
      fallback={
        <main className="browse-page">
          <div className="browse-loading">
            <div className="browse-loading-spinner" />

            <p>Exploring the forest...</p>
          </div>
        </main>
      }>
      <BrowseContent />
    </Suspense>
  );
}
