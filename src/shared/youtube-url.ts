const YOUTUBE_HOST = /(^|\.)youtube(-nocookie)?\.com$/;

/**
 * Pages that host YouTube's player: the watch page, and the /embed/ frames that other sites
 * (Patreon posts, blogs) place inside an iframe. Both expose the same player quality API.
 */
export function isYoutubePlayerUrl({ hostname, pathname }: { hostname: string; pathname: string }): boolean {
  if (!YOUTUBE_HOST.test(hostname)) return false;
  if (pathname.startsWith("/embed/")) return true;
  return pathname === "/watch" && !hostname.includes("nocookie");
}
