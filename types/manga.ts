export interface Manga {
  id: string;
  title: string;
  description: string;
  cover: string;
  status?: string;
  year?: number | null;
  contentRating?: string;
  genres: string[];
}

export interface Chapter {
  id: string;
  mangaId?: string;
  title: string;
  chapter: string | null;
  volume: string | null;
  publishedAt: string;
  translatedLanguage: string;
}

export interface ReadingProgress {
  mangaId: string;
  mangaTitle: string;
  chapterId: string;
  chapterNumber: string | null;
  chapterTitle: string;
  page: number;
  totalPages: number;
  completed: boolean;
  updatedAt: number;
}

export interface ReaderContext {
  chapter: Chapter;
  manga: Manga;
  pages: string[];
  chapters: Chapter[];
  previousChapter: Chapter | null;
  nextChapter: Chapter | null;
}
