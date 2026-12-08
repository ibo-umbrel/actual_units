const YOUTUBE_HOST = /(^|\.)youtube(-nocookie)?\.com$/;

interface UrlParts {
  hostname: string;
  pathname: string;
}

/** YouTube's own watch page. */
export function isYoutubeWatchUrl({ hostname, pathname }: UrlParts): boolean {
  return YOUTUBE_HOST.test(hostname) && !hostname.includes("nocookie") && pathname === "/watch";
}

/** The /embed/ frames that other sites (Patreon posts, blogs) place inside an iframe. */
export function isYoutubeEmbedUrl({ hostname, pathname }: UrlParts): boolean {
  return YOUTUBE_HOST.test(hostname) && pathname.startsWith("/embed/");
}
