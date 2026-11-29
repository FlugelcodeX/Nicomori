"use client";

import { proxiedImage } from "@/lib/images";
import Link from "next/link";
import { useEffect, useState } from "react";
import { History } from "lucide-react";

import { getReadingHistory, ReadingHistory } from "@/lib/userLibrary";

export default function HistoryPage() {
  const [items, setItems] = useState<ReadingHistory[]>([]);

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const result = await getReadingHistory();

      setItems(result);
      setLoading(false);
    }

    load();
  }, []);

  return (
    <main className="profile-page">
      <section className="profile-header">
        <p className="eyebrow">YOUR JOURNEY</p>

        <h1>Reading History</h1>
      </section>

      {loading ? (
        <div className="empty-state">Loading history...</div>
      ) : items.length === 0 ? (
        <div className="empty-state">
          <History size={30} />

          <p>Your reading history is empty.</p>
        </div>
      ) : (
        <div className="history-list">
          {items.map((item) => (
            <Link
              href={`/read/${item.chapter_id}`}
              key={item.chapter_id}
              className="history-item">
              {item.manga_cover && (
                <img src={proxiedImage(item.manga_cover)} referrerPolicy="no-referrer" alt={item.manga_title} />
              )}

              <div>
                <h3>{item.manga_title}</h3>

                <p>
                  {item.chapter_number
                    ? `Chapter ${item.chapter_number}`
                    : item.chapter_title}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
