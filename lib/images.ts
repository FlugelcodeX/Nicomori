/**
 * Routes MangaDex cover images through our own /api/img proxy so the
 * browser never talks to uploads.mangadex.org directly (avoids the 403).
 */
export function proxiedImage(url?: string | null): string {
  if (!url) return "";

  if (url.startsWith("https://uploads.mangadex.org/")) {
    return `/api/img?url=${encodeURIComponent(url)}`;
  }

  return url;
}
