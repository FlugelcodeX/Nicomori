import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { getReaderContext } from "@/lib/mangadex";
import Reader from "@/components/Reader";

interface PageProps {
  params: Promise<{
    chapterId: string;
  }>;
}

export default async function ReaderPage({ params }: PageProps) {
  const { chapterId } = await params;

  const context = await getReaderContext(chapterId);

  if (!context) {
    return (
      <main className="reader-error">
        <h1>Chapter unavailable</h1>

        <p>NicoMori couldn't load this chapter.</p>

        <Link href="/" className="primary-button">
          <ArrowLeft size={18} />
          Return to NicoMori
        </Link>
      </main>
    );
  }

  return (
    <Reader
      pages={context.pages}
      chapter={context.chapter}
      manga={context.manga}
      chapters={context.chapters}
      previousChapter={context.previousChapter}
      nextChapter={context.nextChapter}
    />
  );
}
